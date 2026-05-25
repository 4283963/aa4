import cv2
import numpy as np
import time
from typing import Dict, Any, List, Tuple

from app.config import settings


class GoldenFlowerAnalyzer:
    def __init__(self):
        self.lower_yellow = np.array([15, 40, 40])
        self.upper_yellow = np.array([35, 255, 255])
        self.min_radius = settings.MIN_GOLDEN_FLOWER_SIZE
        self.max_radius = settings.MAX_GOLDEN_FLOWER_SIZE
        self.max_dimension = settings.MAX_IMAGE_DIMENSION
        self.analysis_timeout = settings.ANALYSIS_TIMEOUT_SECONDS

    def _resize_image_if_needed(self, img: np.ndarray) -> Tuple[np.ndarray, float]:
        height, width = img.shape[:2]
        scale = 1.0

        max_dim = max(height, width)
        if max_dim > self.max_dimension:
            scale = self.max_dimension / max_dim
            new_width = int(width * scale)
            new_height = int(height * scale)
            img = cv2.resize(img, (new_width, new_height), interpolation=cv2.INTER_AREA)

        return img, scale

    def analyze_image(self, image_path: str) -> Dict[str, Any]:
        start_time = time.time()

        img = cv2.imread(image_path)
        if img is None:
            raise ValueError(f"无法读取图像: {image_path}")

        original_height, original_width = img.shape[:2]

        img, scale = self._resize_image_if_needed(img)

        hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)

        mask = cv2.inRange(hsv, self.lower_yellow, self.upper_yellow)

        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel, iterations=1)
        mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel, iterations=1)

        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

        flowers = []
        min_area = 5 * scale * scale

        for contour in contours:
            if time.time() - start_time > self.analysis_timeout:
                break

            area = cv2.contourArea(contour)
            if area < min_area:
                continue

            (x, y), radius = cv2.minEnclosingCircle(contour)
            radius = int(radius)

            if self.min_radius <= radius <= self.max_radius:
                perimeter = cv2.arcLength(contour, True)
                if perimeter > 0:
                    circularity = 4 * np.pi * area / (perimeter * perimeter)
                    if circularity > 0.3:
                        flowers.append({
                            'x': int(x / scale),
                            'y': int(y / scale),
                            'radius': int(radius / scale),
                            'area': area / (scale * scale),
                            'circularity': circularity
                        })

        flower_count = len(flowers)
        total_area = sum(f['area'] for f in flowers)
        avg_size = total_area / flower_count if flower_count > 0 else 0
        avg_radius = sum(f['radius'] for f in flowers) / flower_count if flower_count > 0 else 0

        image_area = original_width * original_height
        density = (total_area / image_area) * 100 if image_area > 0 else 0

        quality_score, quality_level = self._calculate_quality(
            flower_count, density, avg_radius
        )

        return {
            'flower_count': flower_count,
            'average_size': float(avg_size),
            'average_radius': float(avg_radius),
            'density': float(density),
            'quality_score': float(quality_score),
            'quality_level': quality_level,
            'flowers': flowers[:100],
            'image_size': {
                'width': original_width,
                'height': original_height
            },
            'analysis_time': time.time() - start_time
        }

    def _calculate_quality(
        self, count: int, density: float, avg_radius: float
    ) -> Tuple[float, str]:
        score = 0.0

        if count >= 50:
            score += 40
        elif count >= 30:
            score += 30
        elif count >= 15:
            score += 20
        elif count >= 5:
            score += 10

        if density >= 15:
            score += 30
        elif density >= 10:
            score += 25
        elif density >= 5:
            score += 15
        elif density >= 2:
            score += 8

        if 8 <= avg_radius <= 20:
            score += 30
        elif 5 <= avg_radius <= 25:
            score += 20
        elif 3 <= avg_radius <= 30:
            score += 10

        if score >= 80:
            level = "excellent"
        elif score >= 60:
            level = "good"
        elif score >= 40:
            level = "medium"
        elif score >= 20:
            level = "poor"
        else:
            level = "very_poor"

        return score, level

    def generate_analysis_report(self, analysis: Dict[str, Any]) -> str:
        report_parts = [
            f"金花颗粒数量: {analysis['flower_count']}",
            f"平均粒径: {analysis['average_radius']:.1f}px",
            f"覆盖率: {analysis['density']:.2f}%",
            f"质量评分: {analysis['quality_score']:.1f}",
            f"质量等级: {self._translate_level(analysis['quality_level'])}"
        ]
        return "\n".join(report_parts)

    def _translate_level(self, level: str) -> str:
        translations = {
            "excellent": "优秀",
            "good": "良好",
            "medium": "中等",
            "poor": "较差",
            "very_poor": "极差"
        }
        return translations.get(level, "未知")
