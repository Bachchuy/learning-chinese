import unittest
from pathlib import Path

from sfpipe.asr import AsrResult, AsrSegment
from sfpipe.inventory import build_mp3_inventory
from sfpipe.manifest import LessonSource
from sfpipe.validate import validate_inventory


def _dummy_source() -> LessonSource:
    return LessonSource(
        lesson="v1-l7",
        volume=1,
        lesson_no=7,
        pdf_pages=7,
        mp3_seconds=15.0,
        pdf_path=Path("v1-l7.pdf"),
        pdf_sha256="a" * 64,
        pdf_bytes=100,
        mp3_path=Path("v1-l7.mp3"),
        mp3_sha256="b" * 64,
        mp3_bytes=200,
    )


class TestInventory(unittest.TestCase):
    def test_ordered_segments_silence_and_cer_certainty(self) -> None:
        pri = AsrResult(
            engine_name="faster-whisper",
            engine_version="1.1.0",
            model_id="large-v3",
            duration=15.0,
            segments=[
                AsrSegment(start=0.5, end=2.5, text="第七课，你吃什么？"),
                AsrSegment(start=7.0, end=9.0, text="中午你去哪儿吃饭？"),
            ],
        )
        sec = AsrResult(
            engine_name="funasr",
            engine_version="1.2.0",
            model_id="paraformer-zh",
            duration=15.0,
            segments=[
                AsrSegment(start=0.6, end=2.4, text="第七课你吃什么"),
                AsrSegment(start=7.1, end=8.9, text="完全不同的句子在这里"),
            ],
        )
        inv = build_mp3_inventory(_dummy_source(), pri, sec)
        self.assertEqual(validate_inventory(inv), [])
        self.assertTrue(inv["listeningPerformed"])
        roles = [s["role"] for s in inv["segments"]]
        # Segment 1 (0.5-2.5), silence gap (2.5-7.0 > 3s), segment 2 (7.0-9.0), trailing silence (9.0-15.0 > 3s)
        self.assertEqual(roles, ["utterance", "silence", "utterance", "silence"])
        self.assertEqual(inv["segments"][0]["certainty"], "high")
        self.assertEqual(inv["segments"][2]["certainty"], "uncertain")
        self.assertIsNone(inv["segments"][0]["pinyinHeard"])

    def test_decode_audio_16k_mono_ffmpeg_and_fallback(self) -> None:
        from unittest.mock import MagicMock, patch
        import numpy as np
        from sfpipe.asr.whisper_asr import decode_audio_16k_mono

        pcm = np.array([0.0, 0.25, -0.25], dtype=np.float32)
        ok_proc = MagicMock(returncode=0, stdout=pcm.tobytes())
        with patch("sfpipe.asr.whisper_asr.subprocess.run", return_value=ok_proc):
            out = decode_audio_16k_mono(Path("dummy.mp3"))
        self.assertIsInstance(out, np.ndarray)
        self.assertEqual(out.dtype, np.float32)
        self.assertTrue(np.allclose(out, pcm))

        with patch("sfpipe.asr.whisper_asr.subprocess.run", side_effect=FileNotFoundError("no ffmpeg")):
            fallback = decode_audio_16k_mono(Path("dummy.mp3"))
        self.assertTrue(isinstance(fallback, (str, np.ndarray)))


if __name__ == "__main__":
    unittest.main()
