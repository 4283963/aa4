const API_BASE_URL = 'http://localhost:8000';

export const API_CONFIG = {
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
};

export const QUALITY_LEVELS = {
  excellent: { label: '优秀', color: '#4CAF50', bgColor: '#E8F5E9' },
  good: { label: '良好', color: '#8BC34A', bgColor: '#F1F8E9' },
  medium: { label: '中等', color: '#FFC107', bgColor: '#FFFDE7' },
  poor: { label: '较差', color: '#FF9800', bgColor: '#FFF3E0' },
  very_poor: { label: '极差', color: '#F44336', bgColor: '#FFEBEE' },
  pending: { label: '待检测', color: '#9E9E9E', bgColor: '#F5F5F5' },
};

export const STAGES = {
  drying: { label: '烘干中', color: '#2196F3' },
  flowering: { label: '发花中', color: '#FF9800' },
  flowering_completed: { label: '发花完成', color: '#4CAF50' },
  completed: { label: '已完成', color: '#9E9E9E' },
};

export const getQualityLevelInfo = (level) => {
  return QUALITY_LEVELS[level] || QUALITY_LEVELS.pending;
};

export const getStageInfo = (stage) => {
  return STAGES[stage] || { label: stage, color: '#9E9E9E' };
};
