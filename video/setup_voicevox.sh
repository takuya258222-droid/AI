#!/bin/sh
# VOICEVOX (ずんだもん等の声) を video/.voicevox に導入する。利用規約: https://voicevox.hiroshiba.jp/term/
set -e
cd "$(dirname "$0")"
mkdir -p .voicevox && cd .voicevox
V=0.17.0
W=voicevox_core-$V-cp310-abi3-manylinux_2_34_x86_64.whl
curl -fsSL -o $W https://github.com/VOICEVOX/voicevox_core/releases/download/$V/$W
pip install pyopenjtalk ./$W
curl -fsSL -o ort.tgz https://github.com/VOICEVOX/onnxruntime-builder/releases/download/voicevox_onnxruntime-1.17.3/voicevox_onnxruntime-linux-x64-1.17.3.tgz
tar xzf ort.tgz && cp voicevox_onnxruntime-linux-x64-1.17.3/lib/libvoicevox_onnxruntime.so.1.17.3 libvoicevox_onnxruntime.so
curl -fsSL -o 0.vvm https://github.com/VOICEVOX/voicevox_vvm/releases/download/0.16.0/0.vvm
curl -fsSL -o s0.vvm https://github.com/VOICEVOX/voicevox_vvm/releases/download/0.16.0/s0.vvm
rm -rf ort.tgz voicevox_onnxruntime-linux-x64-1.17.3 $W
