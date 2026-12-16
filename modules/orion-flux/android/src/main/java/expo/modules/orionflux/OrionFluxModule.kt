package expo.modules.orionflux

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Build
import androidx.annotation.Keep
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream
import java.util.UUID
import kotlin.math.min
import kotlin.math.sqrt

class OrionFluxModule : Module() {
  private val context
    get() = appContext.reactContext
      ?: throw IllegalStateException("Contesto Android non disponibile.")

  override fun definition() = ModuleDefinition {
    Name("OrionFlux")
    Events("onProgress")

    AsyncFunction("startBackgroundGeneration") { kind: String ->
      OrionGenerationService.start(context, kind)
    }

    AsyncFunction("finishBackgroundGeneration") { kind: String, succeeded: Boolean ->
      OrionGenerationService.finish(context, kind, succeeded)
    }

    AsyncFunction("getRuntimeStatus") {
      runtimeStatus()
    }

    AsyncFunction("initialize") Coroutine { diffusionUri: String, encoderUri: String, vaeUri: String ->
      withContext(Dispatchers.IO) {
        ensureRuntimeEnabled()
        val diffusionPath = requireModelFile(diffusionUri, "FLUX.2 Klein")
        val encoderPath = requireModelFile(encoderUri, "Qwen3 4B")
        val vaePath = requireModelFile(vaeUri, "FLUX.2 VAE")
        nativeInitialize(diffusionPath, encoderPath, vaePath)
      }
    }

    AsyncFunction("generate") Coroutine {
        prompt: String,
        width: Double,
        height: Double,
        steps: Double,
        referenceUri: String? ->
      withContext(Dispatchers.IO) {
        ensureRuntimeEnabled()
        val cleanPrompt = prompt.trim()
        if (cleanPrompt.isEmpty()) {
          throw IllegalArgumentException("Scrivi una descrizione prima di generare.")
        }
        if (cleanPrompt.length > 2000) {
          throw IllegalArgumentException("La descrizione supera il limite di 2.000 caratteri.")
        }

        val safeWidth = width.toInt().coerceIn(256, 1024)
        val safeHeight = height.toInt().coerceIn(256, 1024)
        val safeSteps = steps.toInt().coerceIn(1, 8)
        val reference = referenceUri?.takeIf { it.isNotBlank() }?.let(::decodeReferenceImage)
        val rgb = nativeGenerate(
          cleanPrompt,
          safeWidth,
          safeHeight,
          safeSteps,
          -1,
          reference?.rgb,
          reference?.width ?: 0,
          reference?.height ?: 0,
        )
        saveRgbPng(rgb)
      }
    }

    Function("cancel") {
      if (nativeLibraryLoaded) nativeCancel()
    }

    OnDestroy {
      if (nativeLibraryLoaded) {
        nativeCancel()
        nativeRelease()
      }
    }
  }

  private fun runtimeStatus(): Map<String, Any> {
    val arm64 = Build.SUPPORTED_ABIS.any { it == "arm64-v8a" }
    val configuredEnabled = BuildConfig.ORION_FLUX_ENABLED
    val validated = BuildConfig.ORION_FLUX_VALIDATED
    val enabled = nativeLibraryLoaded && arm64 && configuredEnabled
    val reason = when {
      !nativeLibraryLoaded -> "La libreria nativa FLUX.2 non è caricata in questa build."
      !arm64 -> "Il runtime è compilato solo per dispositivi Android arm64-v8a."
      !configuredEnabled -> "La generazione FLUX.2 non è abilitata in questa build."
      !validated -> "Generazione abilitata ma non validata su telefono: caricamento, stabilità, memoria e risultati possono variare o fallire."
      else -> ""
    }
    return mapOf(
      "nativeLibraryLoaded" to nativeLibraryLoaded,
      "arm64Device" to arm64,
      "validated" to validated,
      "enabled" to enabled,
      "device" to "${Build.MANUFACTURER} ${Build.MODEL}".trim(),
      "reason" to reason,
    )
  }

  private fun ensureRuntimeEnabled() {
    val status = runtimeStatus()
    if (status["enabled"] != true) {
      throw IllegalStateException(status["reason"] as? String ?: "Runtime non disponibile.")
    }
  }

  private fun requireModelFile(uriOrPath: String, label: String): String {
    val uri = Uri.parse(uriOrPath)
    val path = if (uri.scheme == "file") uri.path else uriOrPath
    val file = path?.let(::File)
    if (file == null || !file.isFile || file.length() <= 0L) {
      throw IllegalArgumentException("File $label assente o non valido.")
    }
    return file.absolutePath
  }

  private data class ReferenceImage(val rgb: ByteArray, val width: Int, val height: Int)

  private fun decodeReferenceImage(uriString: String): ReferenceImage {
    val uri = Uri.parse(uriString)
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    openImageStream(uri).use { input -> BitmapFactory.decodeStream(input, null, bounds) }
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0) {
      throw IllegalArgumentException("Impossibile leggere l’immagine di riferimento.")
    }

    var sampleSize = 1
    while (bounds.outWidth / sampleSize > 2048 || bounds.outHeight / sampleSize > 2048) {
      sampleSize *= 2
    }
    val options = BitmapFactory.Options().apply { inSampleSize = sampleSize }
    var bitmap = openImageStream(uri).use { input ->
      BitmapFactory.decodeStream(input, null, options)
    } ?: throw IllegalArgumentException("Formato immagine non supportato.")

    val area = bitmap.width.toDouble() * bitmap.height.toDouble()
    val scale = min(1.0, sqrt(1_048_576.0 / area))
    if (scale < 1.0) {
      val resized = Bitmap.createScaledBitmap(
        bitmap,
        (bitmap.width * scale).toInt().coerceAtLeast(16),
        (bitmap.height * scale).toInt().coerceAtLeast(16),
        true,
      )
      if (resized !== bitmap) bitmap.recycle()
      bitmap = resized
    }

    val width = bitmap.width
    val height = bitmap.height
    val pixels = IntArray(width * height)
    bitmap.getPixels(pixels, 0, width, 0, 0, width, height)
    bitmap.recycle()

    val rgb = ByteArray(width * height * 3)
    var offset = 0
    for (pixel in pixels) {
      rgb[offset++] = ((pixel shr 16) and 0xFF).toByte()
      rgb[offset++] = ((pixel shr 8) and 0xFF).toByte()
      rgb[offset++] = (pixel and 0xFF).toByte()
    }
    return ReferenceImage(rgb, width, height)
  }

  private fun openImageStream(uri: Uri) = when (uri.scheme) {
    "file" -> File(uri.path ?: throw IllegalArgumentException("Percorso immagine non valido.")).inputStream()
    "content" -> context.contentResolver.openInputStream(uri)
      ?: throw IllegalArgumentException("Impossibile aprire l’immagine selezionata.")
    else -> throw IllegalArgumentException("URI immagine non supportato.")
  }

  private fun saveRgbPng(payload: ByteArray): String {
    if (payload.size < 8) throw IllegalStateException("Il runtime non ha restituito un’immagine valida.")
    val width = (payload[0].toInt() and 0xFF) or
      ((payload[1].toInt() and 0xFF) shl 8) or
      ((payload[2].toInt() and 0xFF) shl 16) or
      ((payload[3].toInt() and 0xFF) shl 24)
    val height = (payload[4].toInt() and 0xFF) or
      ((payload[5].toInt() and 0xFF) shl 8) or
      ((payload[6].toInt() and 0xFF) shl 16) or
      ((payload[7].toInt() and 0xFF) shl 24)
    if (width !in 1..2048 || height !in 1..2048) {
      throw IllegalStateException("Dimensioni immagine restituite non valide.")
    }
    val pixelCount = width.toLong() * height.toLong()
    val rgbLength = pixelCount * 3L
    if (rgbLength > Int.MAX_VALUE || payload.size < 8L + rgbLength) {
      throw IllegalStateException("Dati immagine incompleti dal runtime.")
    }

    val colors = IntArray(pixelCount.toInt())
    var source = 8
    for (index in colors.indices) {
      val red = payload[source++].toInt() and 0xFF
      val green = payload[source++].toInt() and 0xFF
      val blue = payload[source++].toInt() and 0xFF
      colors[index] = (0xFF shl 24) or (red shl 16) or (green shl 8) or blue
    }

    val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    bitmap.setPixels(colors, 0, width, 0, 0, width, height)
    val outputDirectory = File(context.filesDir, "generated-images")
    if (!outputDirectory.exists() && !outputDirectory.mkdirs()) {
      bitmap.recycle()
      throw IllegalStateException("Impossibile creare la cartella privata delle immagini.")
    }
    val output = File(outputDirectory, "orion-flux-${System.currentTimeMillis()}-${UUID.randomUUID().toString().take(8)}.png")
    try {
      FileOutputStream(output).use { stream ->
        if (!bitmap.compress(Bitmap.CompressFormat.PNG, 100, stream)) {
          throw IllegalStateException("Salvataggio PNG non riuscito.")
        }
        stream.flush()
      }
    } finally {
      bitmap.recycle()
    }
    return Uri.fromFile(output).toString()
  }

  @Keep
  @Suppress("unused")
  private fun onNativeProgress(completed: Int, total: Int, stage: String?) {
    val fraction = if (total > 0) (completed.toDouble() / total).coerceIn(0.0, 1.0) else -1.0
    sendEvent(
      "onProgress",
      mapOf(
        "stage" to (stage ?: "generation"),
        "completed" to completed,
        "total" to total,
        "percent" to if (fraction >= 0.0) fraction * 100.0 else null,
      ),
    )
  }

  private external fun nativeInitialize(diffusionPath: String, encoderPath: String, vaePath: String)
  private external fun nativeGenerate(
    prompt: String,
    width: Int,
    height: Int,
    steps: Int,
    seed: Int,
    referenceRgb: ByteArray?,
    referenceWidth: Int,
    referenceHeight: Int,
  ): ByteArray
  private external fun nativeCancel()
  private external fun nativeRelease()

  companion object {
    private val nativeLibraryLoaded: Boolean = try {
      System.loadLibrary("orion_flux")
      true
    } catch (_: UnsatisfiedLinkError) {
      false
    }
  }
}
