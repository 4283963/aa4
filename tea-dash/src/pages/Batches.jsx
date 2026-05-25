import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { teaApi } from '../services/api';
import { getQualityLevelInfo } from '../utils/format';
import '../styles/batches.css';

const Batches = () => {
  const [batches, setBatches] = useState([]);
  const [batchStats, setBatchStats] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBatches();
  }, []);

  const loadBatches = async () => {
    try {
      const response = await teaApi.getBatches();
      const batchNumbers = response.data.batches || [];
      setBatches(batchNumbers);

      const statsPromises = batchNumbers.map((batch) =>
        teaApi.getBatchStats(batch).then((res) => ({ batch, stats: res.data }))
      );
      const results = await Promise.all(statsPromises);

      const statsMap = {};
      results.forEach(({ batch, stats }) => {
        statsMap[batch] = stats;
      });
      setBatchStats(statsMap);
    } catch (error) {
      console.error('加载批次列表失败:', error);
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
    <div className="batches">
      <div className="page-header">
        <h1 className="page-title">批次管理</h1>
      </div>

      {batches.length === 0 ? (
        <div className="empty-container">
          <div className="empty-icon">📦</div>
          <p className="empty-title">暂无批次数据</p>
          <p className="empty-desc">创建茶砖时输入批次号即可创建批次</p>
        </div>
      ) : (
        <div className="batches-grid">
          {batches.map((batch) => {
            const stats = batchStats[batch];
            const avgScore = stats?.average_score;

            return (
              <Link
                key={batch}
                to={`/batches/${encodeURIComponent(batch)}`}
                className="batch-card"
              >
                <div className="batch-header">
                  <h3 className="batch-name">{batch}</h3>
                  <span className="batch-count">
                    {stats?.total_bricks || 0} 块茶砖
                  </span>
                </div>

                <div className="batch-stats">
                  <div className="stat-row">
                    <span className="stat-label">平均评分</span>
                    <span
                      className={`stat-value ${
                        avgScore && avgScore >= 60 ? 'stat-value-good' : ''
                      }`}
                    >
                      {avgScore !== null && avgScore !== undefined
                        ? avgScore.toFixed(1)
                        : '-'}
                    </span>
                  </div>

                  <div className="quality-distribution">
                    <div className="quality-bar">
                      <div
                        className="quality-segment quality-excellent"
                        style={{ width: `${getPercentage(stats?.excellent_count, stats?.total_bricks)}%` }}
                      />
                      <div
                        className="quality-segment quality-good"
                        style={{ width: `${getPercentage(stats?.good_count, stats?.total_bricks)}%` }}
                      />
                      <div
                        className="quality-segment quality-medium"
                        style={{ width: `${getPercentage(stats?.medium_count, stats?.total_bricks)}%` }}
                      />
                      <div
                        className="quality-segment quality-poor"
                        style={{ width: `${getPercentage(stats?.poor_count, stats?.total_bricks)}%` }}
                      />
                      <div
                        className="quality-segment quality-very-poor"
                        style={{ width: `${getPercentage(stats?.very_poor_count, stats?.total_bricks)}%` }}
                      />
                      <div
                        className="quality-segment quality-pending"
                        style={{ width: `${getPercentage(stats?.pending_count, stats?.total_bricks)}%` }}
                      />
                    </div>
                    <div className="quality-legend">
                      <span>
                        <i className="legend-dot" style={{ backgroundColor: '#4CAF50' }} />
                        优秀 {stats?.excellent_count || 0}
                      </span>
                      <span>
                        <i className="legend-dot" style={{ backgroundColor: '#8BC34A' }} />
                        良好 {stats?.good_count || 0}
                      </span>
                      <span>
                        <i className="legend-dot" style={{ backgroundColor: '#FFC107' }} />
                        中等 {stats?.medium_count || 0}
                      </span>
                      <span>
                        <i className="legend-dot" style={{ backgroundColor: '#FF9800' }} />
                        较差 {stats?.poor_count || 0}
                      </span>
                      <span>
                        <i className="legend-dot" style={{ backgroundColor: '#F44336' }} />
                        极差 {stats?.very_poor_count || 0}
                      </span>
                      <span>
                        <i className="legend-dot" style={{ backgroundColor: '#9E9E9E' }} />
                        待检 {stats?.pending_count || 0}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

const getPercentage = (count, total) => {
  if (!count || !total) return 0;
  return (count / total) * 100;
};

export default Batches;
