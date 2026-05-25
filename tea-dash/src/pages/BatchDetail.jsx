import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { teaApi } from '../services/api';
import {
  getQualityLevelInfo,
  getStageInfo,
  formatDate,
  formatDateTime,
} from '../utils/format';
import '../styles/batch-detail.css';

const BatchDetail = () => {
  const { batchNumber } = useParams();
  const decodedBatch = decodeURIComponent(batchNumber);
  const [stats, setStats] = useState(null);
  const [bricks, setBricks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [batchNumber]);

  const loadData = async () => {
    try {
      const [statsRes, bricksRes] = await Promise.all([
        teaApi.getBatchStats(decodedBatch),
        teaApi.getTeaBricks({ batch_number: decodedBatch }),
      ]);
      setStats(statsRes.data);
      setBricks(bricksRes.data);
    } catch (error) {
      console.error('加载批次详情失败:', error);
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

  return (
    <div className="batch-detail">
      <div className="page-header">
        <div>
          <Link to="/batches" className="back-link">
            ← 返回批次列表
          </Link>
          <h1 className="page-title">批次: {decodedBatch}</h1>
          <p className="page-subtitle">共 {stats?.total_bricks || 0} 块茶砖</p>
        </div>
      </div>

      {stats && (
        <div className="stats-summary">
          <div className="stat-card-mini">
            <div className="stat-icon-mini">📊</div>
            <div>
              <div className="stat-value-mini">
                {stats.average_score !== null
                  ? stats.average_score.toFixed(1)
                  : '-'}
              </div>
              <div className="stat-label-mini">平均评分</div>
            </div>
          </div>

          <div className="stat-card-mini stat-success">
            <div className="stat-icon-mini">✅</div>
            <div>
              <div className="stat-value-mini">{stats.excellent_count + stats.good_count}</div>
              <div className="stat-label-mini">合格茶砖</div>
            </div>
          </div>

          <div className="stat-card-mini stat-warning">
            <div className="stat-icon-mini">⚠️</div>
            <div>
              <div className="stat-value-mini">{stats.medium_count + stats.poor_count + stats.very_poor_count}</div>
              <div className="stat-label-mini">待改进</div>
            </div>
          </div>

          <div className="stat-card-mini stat-info">
            <div className="stat-icon-mini">⏳</div>
            <div>
              <div className="stat-value-mini">{stats.pending_count}</div>
              <div className="stat-label-mini">待检测</div>
            </div>
          </div>
        </div>
      )}

      <div className="quality-overview">
        <h3 className="section-title">质量分布</h3>
        {stats && (
          <div className="quality-chart">
            <QualityBar label="优秀" count={stats.excellent_count} color="#4CAF50" total={stats.total_bricks} />
            <QualityBar label="良好" count={stats.good_count} color="#8BC34A" total={stats.total_bricks} />
            <QualityBar label="中等" count={stats.medium_count} color="#FFC107" total={stats.total_bricks} />
            <QualityBar label="较差" count={stats.poor_count} color="#FF9800" total={stats.total_bricks} />
            <QualityBar label="极差" count={stats.very_poor_count} color="#F44336" total={stats.total_bricks} />
            <QualityBar label="待检" count={stats.pending_count} color="#9E9E9E" total={stats.total_bricks} />
          </div>
        )}
      </div>

      <div className="info-card">
        <h3 className="card-title">茶砖列表</h3>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>茶砖编号</th>
                <th>当前阶段</th>
                <th>发花评分</th>
                <th>金花密度</th>
                <th>质量等级</th>
                <th>开始日期</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {bricks.map((brick) => {
                const qualityInfo = getQualityLevelInfo(brick.quality_level);
                const stageInfo = getStageInfo(brick.current_stage);
                return (
                  <tr key={brick.id}>
                    <td>
                      <Link to={`/tea-bricks/${brick.id}`} className="brick-link">
                        {brick.brick_number}
                      </Link>
                    </td>
                    <td>
                      <span
                        className="stage-badge"
                        style={{ backgroundColor: stageInfo.color }}
                      >
                        {stageInfo.label}
                      </span>
                    </td>
                    <td>
                      {brick.golden_flower_score !== null
                        ? brick.golden_flower_score.toFixed(1)
                        : '-'}
                    </td>
                    <td>
                      {brick.golden_flower_density !== null
                        ? `${brick.golden_flower_density.toFixed(2)}%`
                        : '-'}
                    </td>
                    <td>
                      <span
                        className="quality-badge"
                        style={{
                          backgroundColor: qualityInfo.bgColor,
                          color: qualityInfo.color,
                        }}
                      >
                        {qualityInfo.label}
                      </span>
                    </td>
                    <td>{formatDate(brick.drying_start_date)}</td>
                    <td>
                      <Link
                        to={`/tea-bricks/${brick.id}`}
                        className="btn btn-sm btn-info"
                      >
                        查看
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const QualityBar = ({ label, count, color, total }) => {
  const percentage = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="quality-bar-item">
      <div className="quality-bar-label">
        <span>{label}</span>
        <span className="quality-bar-count">{count}</span>
      </div>
      <div className="quality-bar-track">
        <div
          className="quality-bar-fill"
          style={{ width: `${percentage}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
};

export default BatchDetail;
