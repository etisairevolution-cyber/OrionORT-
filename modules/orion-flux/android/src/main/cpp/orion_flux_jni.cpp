#include <jni.h>

#include <algorithm>
#include <atomic>
#include <cstdint>
#include <memory>
#include <mutex>
#include <string>
#include <thread>
#include <vector>

#include "stable-diffusion.h"

namespace {

std::mutex g_context_mutex;
sd_ctx_t* g_context = nullptr;
std::atomic<sd_ctx_t*> g_active_context{nullptr};

std::string javaString(JNIEnv* env, jstring value) {
    if (value == nullptr) return {};
    const char* chars = env->GetStringUTFChars(value, nullptr);
    if (chars == nullptr) return {};
    std::string result(chars);
    env->ReleaseStringUTFChars(value, chars);
    return result;
}

void throwJava(JNIEnv* env, const std::string& message) {
    if (env->ExceptionCheck()) return;
    jclass exception_class = env->FindClass("java/lang/IllegalStateException");
    if (exception_class != nullptr) {
        env->ThrowNew(exception_class, message.c_str());
        env->DeleteLocalRef(exception_class);
    }
}

std::string statusMessage(const std::string& fallback) {
    const char* detail = sd_get_last_error();
    if (detail != nullptr && detail[0] != '\0') return detail;
    return fallback;
}

bool setString(JNIEnv* env, sd_opt_t* options, const char* key, const std::string& value) {
    const sd_status_t status = sd_opt_set_string(options, key, value.c_str());
    if (status == SD_STATUS_OK) return true;
    throwJava(env, statusMessage(std::string("Impostazione non supportata: ") + key).c_str());
    return false;
}

bool setInt(JNIEnv* env, sd_opt_t* options, const char* key, int64_t value) {
    const sd_status_t status = sd_opt_set_int(options, key, value);
    if (status == SD_STATUS_OK) return true;
    throwJava(env, statusMessage(std::string("Impostazione non supportata: ") + key).c_str());
    return false;
}

struct ProgressCallbackData {
    JNIEnv* env;
    jobject module;
    jmethodID method;
};

void onProgress(const sd_generation_progress_t* progress, void* user_data) {
    if (progress == nullptr || user_data == nullptr) return;
    auto* data = static_cast<ProgressCallbackData*>(user_data);
    if (data->env == nullptr || data->module == nullptr || data->method == nullptr) return;

    const std::string stage = progress->stage != nullptr ? progress->stage : "generation";
    jstring java_stage = data->env->NewStringUTF(stage.c_str());
    if (java_stage == nullptr) return;
    const int completed = static_cast<int>(std::clamp<int64_t>(progress->completed, 0, INT32_MAX));
    const int total = static_cast<int>(std::clamp<int64_t>(progress->total, 0, INT32_MAX));
    data->env->CallVoidMethod(data->module, data->method, completed, total, java_stage);
    data->env->DeleteLocalRef(java_stage);
    if (data->env->ExceptionCheck()) data->env->ExceptionClear();
}

}  // namespace

extern "C" JNIEXPORT void JNICALL
Java_expo_modules_orionflux_OrionFluxModule_nativeInitialize(
    JNIEnv* env,
    jobject /* module */,
    jstring diffusion_path_value,
    jstring encoder_path_value,
    jstring vae_path_value) {
    std::lock_guard<std::mutex> lock(g_context_mutex);
    g_active_context.store(nullptr, std::memory_order_release);
    if (g_context != nullptr) {
        sd_ctx_free(g_context);
        g_context = nullptr;
    }

    const std::string diffusion_path = javaString(env, diffusion_path_value);
    const std::string encoder_path = javaString(env, encoder_path_value);
    const std::string vae_path = javaString(env, vae_path_value);
    if (diffusion_path.empty() || encoder_path.empty() || vae_path.empty()) {
        throwJava(env, "Percorsi dei tre componenti FLUX.2 obbligatori.");
        return;
    }

    std::unique_ptr<sd_ctx_opt_t, decltype(&sd_opt_free)> options(sd_ctx_opt_create(), &sd_opt_free);
    if (!options) {
        throwJava(env, "Memoria insufficiente per creare le opzioni FLUX.2.");
        return;
    }

    const unsigned int cores = std::max(1u, std::thread::hardware_concurrency());
    const int threads = static_cast<int>(std::min(4u, cores));
    if (!setString(env, options.get(), "diffusion_model_path", diffusion_path) ||
        !setString(env, options.get(), "llm_path", encoder_path) ||
        !setString(env, options.get(), "vae_path", vae_path) ||
        !setString(env, options.get(), "params_backend", "cpu") ||
        !setInt(env, options.get(), "n_threads", threads)) {
        return;
    }

    sd_ctx_t* candidate = nullptr;
    const sd_status_t status = sd_ctx_create(options.get(), &candidate);
    if (status != SD_STATUS_OK || candidate == nullptr) {
        throwJava(env, statusMessage("Creazione del contesto FLUX.2 non riuscita."));
        return;
    }
    g_context = candidate;
    g_active_context.store(g_context, std::memory_order_release);
}

extern "C" JNIEXPORT jbyteArray JNICALL
Java_expo_modules_orionflux_OrionFluxModule_nativeGenerate(
    JNIEnv* env,
    jobject module,
    jstring prompt_value,
    jint width,
    jint height,
    jint steps,
    jint seed,
    jbyteArray reference_rgb,
    jint reference_width,
    jint reference_height) {
    std::lock_guard<std::mutex> lock(g_context_mutex);
    sd_ctx_t* context = g_context;
    if (context == nullptr) {
        throwJava(env, "Inizializza prima il runtime FLUX.2.");
        return nullptr;
    }

    const std::string prompt = javaString(env, prompt_value);
    if (prompt.empty()) {
        throwJava(env, "Prompt vuoto.");
        return nullptr;
    }
    if (width < 256 || width > 1024 || height < 256 || height > 1024 || steps < 1 || steps > 8) {
        throwJava(env, "Dimensioni o numero di passi non validi.");
        return nullptr;
    }

    std::unique_ptr<sd_img_gen_opt_t, decltype(&sd_opt_free)> options(sd_img_gen_opt_create(), &sd_opt_free);
    if (!options) {
        throwJava(env, "Memoria insufficiente per creare le opzioni di generazione.");
        return nullptr;
    }
    if (!setString(env, options.get(), "prompt", prompt) ||
        !setInt(env, options.get(), "width", width) ||
        !setInt(env, options.get(), "height", height) ||
        !setInt(env, options.get(), "sample.steps", steps) ||
        !setString(env, options.get(), "sample.method", "euler") ||
        !setString(env, options.get(), "sample.scheduler", "flux2") ||
        !setInt(env, options.get(), "seed", seed)) {
        return nullptr;
    }

    sd_tensor_t* reference_tensor = nullptr;
    if (reference_rgb != nullptr) {
        if (reference_width < 16 || reference_height < 16) {
            throwJava(env, "Immagine di riferimento non valida.");
            return nullptr;
        }
        const jsize byte_count = env->GetArrayLength(reference_rgb);
        const int64_t expected = static_cast<int64_t>(reference_width) * reference_height * 3;
        if (expected <= 0 || expected != byte_count) {
            throwJava(env, "Dimensione dei pixel dell’immagine non coerente.");
            return nullptr;
        }
        std::vector<uint8_t> pixels(static_cast<size_t>(byte_count));
        env->GetByteArrayRegion(reference_rgb, 0, byte_count, reinterpret_cast<jbyte*>(pixels.data()));
        if (env->ExceptionCheck()) return nullptr;
        const int64_t shape[3] = {3, reference_width, reference_height};
        reference_tensor = sd_tensor_create(SD_TENSOR_U8, 3, shape, pixels.data(), pixels.size());
        if (reference_tensor == nullptr) {
            throwJava(env, statusMessage("Creazione dell’immagine di riferimento non riuscita."));
            return nullptr;
        }
        const sd_tensor_t* references[1] = {reference_tensor};
        const sd_status_t set_status = sd_opt_set_tensors(options.get(), "ref_images", references, 1);
        sd_tensor_free(reference_tensor);
        reference_tensor = nullptr;
        if (set_status != SD_STATUS_OK) {
            throwJava(env, statusMessage("Immagine di riferimento non accettata dal runtime."));
            return nullptr;
        }
    }

    jclass module_class = env->GetObjectClass(module);
    jmethodID progress_method = module_class == nullptr
        ? nullptr
        : env->GetMethodID(module_class, "onNativeProgress", "(IILjava/lang/String;)V");
    if (module_class != nullptr) env->DeleteLocalRef(module_class);
    if (progress_method == nullptr) {
        throwJava(env, "Listener di avanzamento FLUX.2 non disponibile.");
        return nullptr;
    }

    ProgressCallbackData callback_data{env, module, progress_method};
    const sd_status_t callback_status = sd_ctx_set_progress_callback(context, onProgress, &callback_data, nullptr);
    if (callback_status != SD_STATUS_OK) {
        throwJava(env, statusMessage("Impossibile registrare i progressi FLUX.2."));
        return nullptr;
    }

    sd_result_t* raw_result = nullptr;
    const sd_status_t generation_status = sd_generate_image(context, options.get(), &raw_result);
    sd_ctx_set_progress_callback(context, nullptr, nullptr, nullptr);
    std::unique_ptr<sd_result_t, decltype(&sd_result_free)> result(raw_result, &sd_result_free);
    if (generation_status != SD_STATUS_OK || !result) {
        throwJava(env, statusMessage("Generazione FLUX.2 non riuscita."));
        return nullptr;
    }

    if (sd_result_get_kind(result.get()) != SD_RESULT_IMAGE || sd_result_get_image_count(result.get()) < 1) {
        throwJava(env, "Il runtime non ha restituito immagini.");
        return nullptr;
    }
    const sd_tensor_t* image = sd_result_get_image(result.get(), 0);
    if (image == nullptr || sd_tensor_type(image) != SD_TENSOR_U8 || sd_tensor_rank(image) != 3) {
        throwJava(env, "Formato dell’immagine generata non supportato.");
        return nullptr;
    }

    const int64_t channels = sd_tensor_dim(image, 0);
    const int64_t output_width = sd_tensor_dim(image, 1);
    const int64_t output_height = sd_tensor_dim(image, 2);
    const int64_t image_bytes = sd_tensor_byte_size(image);
    const int64_t expected_image_bytes = channels * output_width * output_height;
    if (channels != 3 || output_width <= 0 || output_height <= 0 || image_bytes != expected_image_bytes ||
        output_width > 2048 || output_height > 2048 || image_bytes > INT32_MAX - 8) {
        throwJava(env, "Dimensione dell’immagine generata non valida.");
        return nullptr;
    }

    std::vector<uint8_t> payload(static_cast<size_t>(image_bytes) + 8);
    const uint32_t out_width = static_cast<uint32_t>(output_width);
    const uint32_t out_height = static_cast<uint32_t>(output_height);
    for (int shift = 0; shift < 32; shift += 8) {
        payload[static_cast<size_t>(shift / 8)] = static_cast<uint8_t>((out_width >> shift) & 0xFF);
        payload[4 + static_cast<size_t>(shift / 8)] = static_cast<uint8_t>((out_height >> shift) & 0xFF);
    }
    const void* image_data = sd_tensor_data(image);
    if (image_data == nullptr) {
        throwJava(env, "Pixel dell’immagine generata non disponibili.");
        return nullptr;
    }
    std::copy_n(static_cast<const uint8_t*>(image_data), static_cast<size_t>(image_bytes), payload.begin() + 8);

    jbyteArray output = env->NewByteArray(static_cast<jsize>(payload.size()));
    if (output == nullptr) return nullptr;
    env->SetByteArrayRegion(output, 0, static_cast<jsize>(payload.size()), reinterpret_cast<const jbyte*>(payload.data()));
    if (env->ExceptionCheck()) return nullptr;
    return output;
}

extern "C" JNIEXPORT void JNICALL
Java_expo_modules_orionflux_OrionFluxModule_nativeCancel(JNIEnv* /* env */, jobject /* module */) {
    sd_ctx_t* context = g_active_context.load(std::memory_order_acquire);
    if (context != nullptr) sd_cancel_generation(context, SD_CANCEL_ALL);
}

extern "C" JNIEXPORT void JNICALL
Java_expo_modules_orionflux_OrionFluxModule_nativeRelease(JNIEnv* /* env */, jobject /* module */) {
    std::lock_guard<std::mutex> lock(g_context_mutex);
    g_active_context.store(nullptr, std::memory_order_release);
    if (g_context != nullptr) {
        sd_ctx_free(g_context);
        g_context = nullptr;
    }
}
