import unittest
import numpy as np
import cv2
import tempfile
import os

from app.image_analyzer import GoldenFlowerAnalyzer


class TestGoldenFlowerAnalyzer(unittest.TestCase):
    def setUp(self):
        self.analyzer = GoldenFlowerAnalyzer()

    def _create_test_image(self, flower_count=10):
        img = np.ones((300, 300, 3), dtype=np.uint8) * 50

        for i in range(flower_count):
            x = 50 + (i % 5) * 50
            y = 50 + (i // 5) * 50
            cv2.circle(img, (x, y), 10, (0, 200, 255), -1)

        return img

    def test_analyze_image_with_flowers(self):
        img = self._create_test_image(flower_count=15)

        with tempfile.NamedTemporaryFile(suffix='.jpg', delete=False) as tmp:
            cv2.imwrite(tmp.name, img)
            result = self.analyzer.analyze_image(tmp.name)
            os.unlink(tmp.name)

        self.assertIn('flower_count', result)
        self.assertGreater(result['flower_count'], 0)
        self.assertIn('quality_score', result)
        self.assertIn('quality_level', result)
        self.assertIn(result['quality_level'], [
            'excellent', 'good', 'medium', 'poor', 'very_poor'
        ])

    def test_analyze_image_no_flowers(self):
        img = np.ones((300, 300, 3), dtype=np.uint8) * 50

        with tempfile.NamedTemporaryFile(suffix='.jpg', delete=False) as tmp:
            cv2.imwrite(tmp.name, img)
            result = self.analyzer.analyze_image(tmp.name)
            os.unlink(tmp.name)

        self.assertEqual(result['flower_count'], 0)
        self.assertEqual(result['quality_score'], 0)
        self.assertEqual(result['quality_level'], 'very_poor')

    def test_generate_analysis_report(self):
        analysis = {
            'flower_count': 25,
            'average_radius': 12.5,
            'density': 8.5,
            'quality_score': 75.0,
            'quality_level': 'good'
        }

        report = self.analyzer.generate_analysis_report(analysis)
        self.assertIn('25', report)
        self.assertIn('良好', report)

    def test_quality_level_translation(self):
        self.assertEqual(self.analyzer._translate_level('excellent'), '优秀')
        self.assertEqual(self.analyzer._translate_level('good'), '良好')
        self.assertEqual(self.analyzer._translate_level('medium'), '中等')
        self.assertEqual(self.analyzer._translate_level('poor'), '较差')
        self.assertEqual(self.analyzer._translate_level('very_poor'), '极差')


if __name__ == '__main__':
    unittest.main()
