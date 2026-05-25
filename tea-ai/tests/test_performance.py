import unittest
import numpy as np
import cv2
import tempfile
import os
import time

from app.image_analyzer import GoldenFlowerAnalyzer
from app.config import settings


class TestPerformance(unittest.TestCase):
    def setUp(self):
        self.analyzer = GoldenFlowerAnalyzer()

    def test_large_image_performance(self):
        large_img = np.ones((4000, 3000, 3), dtype=np.uint8) * 50
        for i in range(100):
            x = 200 + (i % 10) * 300
            y = 200 + (i // 10) * 300
            cv2.circle(large_img, (x, y), 15, (0, 200, 255), -1)

        with tempfile.NamedTemporaryFile(suffix='.jpg', delete=False) as tmp:
            cv2.imwrite(tmp.name, large_img)
            tmp_path = tmp.name

        try:
            start_time = time.time()
            result = self.analyzer.analyze_image(tmp_path)
            elapsed = time.time() - start_time

            self.assertLess(
                elapsed,
                settings.ANALYSIS_TIMEOUT_SECONDS,
                f"分析耗时 {elapsed:.2f}s 超过 {settings.ANALYSIS_TIMEOUT_SECONDS}s 限制"
            )
            self.assertIn('analysis_time', result)
            self.assertLess(result['analysis_time'], settings.ANALYSIS_TIMEOUT_SECONDS)

            print(f"大图 (4000x3000) 分析耗时: {elapsed:.3f}s")
        finally:
            os.unlink(tmp_path)

    def test_medium_image_performance(self):
        img = np.ones((1920, 1080, 3), dtype=np.uint8) * 50
        for i in range(50):
            x = 100 + (i % 10) * 180
            y = 100 + (i // 10) * 100
            cv2.circle(img, (x, y), 12, (0, 200, 255), -1)

        with tempfile.NamedTemporaryFile(suffix='.jpg', delete=False) as tmp:
            cv2.imwrite(tmp.name, img)
            tmp_path = tmp.name

        try:
            start_time = time.time()
            result = self.analyzer.analyze_image(tmp_path)
            elapsed = time.time() - start_time

            self.assertLess(
                elapsed,
                settings.ANALYSIS_TIMEOUT_SECONDS,
                f"分析耗时 {elapsed:.2f}s 超过 {settings.ANALYSIS_TIMEOUT_SECONDS}s 限制"
            )

            print(f"中等图 (1920x1080) 分析耗时: {elapsed:.3f}s")
        finally:
            os.unlink(tmp_path)


if __name__ == '__main__':
    unittest.main()
