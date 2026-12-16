#include "dgl/ops/ffmpeg_process.h"

namespace sd::dgl::ops {

bool ffmpeg_available(bool /* report_invalid_override */) {
    return false;
}

FFmpegOutput run_ffmpeg(const std::vector<std::filesystem::path>& /* args */,
                        const std::vector<uint8_t>& /* input */,
                        size_t /* output_limit */) {
    return {};
}

}  // namespace sd::dgl::ops
