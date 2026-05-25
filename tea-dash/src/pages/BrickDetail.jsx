import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { teaApi } from '../services/api';
import {
  getQualityLevelInfo,
  getStageInfo,
  formatDate,
  formatDateTime,
} from '../utils/format';
import '../styles/brick-detail.css';

const BrickDetail = () => {
  const { id } = useParams();
  const [brick, setBrick] = useState(null);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    try {
      const [brickRes, imagesRes] = await Promise.all([
        teaApi.getTeaBrick(id),
        teaApi.getBrickImages(id),
      ]);
      setBrick(brickRes.data);
      setImages(imagesRes.data);
    } catch (error) {
      console.error('加载茶砖详情失败:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner" />
        <p>加载中...</p>
      </div>
    );
  }

  if (!brick) {
    return (
      <div className="error-container">
        <p>茶砖不存在</p>
        <Link to="/tea-bricks" className="btn btn-primary">
          返回列表
        </Link>
      </div>
    );
  }

  const qualityInfo = getQualityLevelInfo(brick.quality_level);
  const stageInfo = getStageInfo(brick.current_stage);

  return (
    <div className="brick-detail">
      <div className="page-header">
        <div>
          <Link to="/tea-bricks" className="back-link">
            ← 返回列表
          </Link>
          <h1 className="page-title">{brick.brick_number}</h1>
          <p className="page-subtitle">批次: {brick.batch_number}</p>
        </div>
        <div className="header-badges">
          <span
            className="quality-badge-large"
            style={{
              backgroundColor: qualityInfo.bgColor,
              color: qualityInfo.color,
            }}
          >
            {qualityInfo.label}
          </span>
          <span
            className="stage-badge-large"
            style={{ backgroundColor: stageInfo.color }}
          >
            {stageInfo.label}
          </span>
        </div>
      </div>

      <div className="detail-grid">
        <div className="info-card">
          <h3 className="card-title">基本信息</h3>
          <div className="info-list">
            <div className="info-item">
              <span className="info-label">茶砖编号</span>
              <span className="info-value">{brick.brick_number}</span>
            </div>
            <div className="info-item">
              <span className="info-label">批次号</span>
              <span className="info-value">{brick.batch_number}</span>
            </div>
            <div className="info-item">
              <span className="info-label">开始日期</span>
              <span className="info-value">
                {formatDate(brick.drying_start_date)}
              </span>
            </div>
            <div className="info-item">
              <span className="info-label">更新时间</span>
              <span className="info-value">
                {formatDateTime(brick.updated_at)}
              </span>
            </div>
            {brick.notes && (
              <div className="info-item">
                <span className="info-label">备注</span>
                <span className="info-value">{brick.notes}</span>
              </div>
            )}
          </div>
        </div>

        <div className="info-card">
          <h3 className="card-title">发花质量</h3>
          <div className="quality-summary">
            <div className="quality-score">
              <div className="score-value">
                {brick.golden_flower_score !== null
                  ? brick.golden_flower_score.toFixed(1)
                  : '-'}
              </div>
              <div className="score-label">质量评分</div>
            </div>
            <div className="quality-details">
              <div className="info-item">
                <span className="info-label">金花密度</span>
                <span className="info-value">
                  {brick.golden_flower_density !== null
                    ? `${brick.golden_flower_density.toFixed(2)}%`
                    : '-'}
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">质量等级</span>
                <span className="info-value">{qualityInfo.label}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="info-card">
        <h3 className="card-title">检测记录 ({images.length})</h3>
        {images.length === 0 ? (
          <div className="empty-state">
            <p>暂无检测记录</p>
            <p className="empty-hint">使用手机端拍照上传即可查看检测结果</p>
          </div>
        ) : (
          <div className="images-grid">
            {images.map((image) => {
              const imageQuality = getQualityLevelInfo(image.quality_level);
              return (
                <div key={image.id} className="image-card">
                  <div className="image-header">
                    <span className="image-date">
                      {formatDateTime(image.created_at)}
                    </span>
                    <span
                      className="image-quality-badge"
                      style={{
                        backgroundColor: imageQuality.bgColor,
                        color: imageQuality.color,
                      }}
                    >
                      {imageQuality.label}
                    </span>
                  </div>
                  <div className="image-stats">
                    <div className="stat-item">
                      <span className="stat-label">颗粒数</span>
                      <span className="stat-value">{image.flower_count}</span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-label">平均粒径</span>
                      <span className="stat-value">
                        {image.average_size.toFixed(1)}px
                      </span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-label">密度</span>
                      <span className="stat-value">
                        {image.density.toFixed(2)}%
                      </span>
                    </div>
                    <div className="stat-item">
                      <span className="stat-label">评分</span>
                      <span className="stat-value stat-value-score">
                        {image.quality_score.toFixed(1)}
                      </span>
                    </div>
                  </div>
                  {image.analysis_details && (
                    <div className="image-analysis">
                      {image.analysis_details.split('\n').map((line, idx) => (
                        <p key={idx}>{line}</p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default BrickDetail;
