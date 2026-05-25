import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { teaApi } from '../services/api';
import { getQualityLevelInfo, getStageInfo, formatDate } from '../utils/format';
import '../styles/tea-bricks.css';

const TeaBricks = () => {
  const [bricks, setBricks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    batchNumber: '',
    stage: '',
    quality: '',
  });

  useEffect(() => {
    loadBricks();
  }, [filters]);

  const loadBricks = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.batchNumber) params.batch_number = filters.batchNumber;
      if (filters.stage) params.current_stage = filters.stage;
      if (filters.quality) params.quality_level = filters.quality;

      const response = await teaApi.getTeaBricks(params);
      setBricks(response.data);
    } catch (error) {
      console.error('加载茶砖列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleDelete = async (id) => {
    if (!confirm('确定要删除这个茶砖吗？')) return;

    try {
      await teaApi.deleteTeaBrick(id);
      loadBricks();
    } catch (error) {
      console.error('删除失败:', error);
      alert('删除失败');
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
    <div className="tea-bricks">
      <div className="page-header">
        <h1 className="page-title">茶砖管理</h1>
        <div className="header-actions">
          <Link to="/tea-bricks/new" className="btn btn-primary">
            + 新建茶砖
          </Link>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-item">
          <label>批次号</label>
          <input
            type="text"
            placeholder="输入批次号"
            value={filters.batchNumber}
            onChange={(e) => handleFilterChange('batchNumber', e.target.value)}
          />
        </div>

        <div className="filter-item">
          <label>阶段</label>
          <select
            value={filters.stage}
            onChange={(e) => handleFilterChange('stage', e.target.value)}
          >
            <option value="">全部</option>
            <option value="drying">烘干中</option>
            <option value="flowering">发花中</option>
            <option value="flowering_completed">发花完成</option>
            <option value="completed">已完成</option>
          </select>
        </div>

        <div className="filter-item">
          <label>质量</label>
          <select
            value={filters.quality}
            onChange={(e) => handleFilterChange('quality', e.target.value)}
          >
            <option value="">全部</option>
            <option value="excellent">优秀</option>
            <option value="good">良好</option>
            <option value="medium">中等</option>
            <option value="poor">较差</option>
            <option value="very_poor">极差</option>
          </select>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>茶砖编号</th>
              <th>批次号</th>
              <th>当前阶段</th>
              <th>发花评分</th>
              <th>金花密度</th>
              <th>质量等级</th>
              <th>开始日期</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {bricks.length === 0 ? (
              <tr>
                <td colSpan="8" className="empty-cell">
                  暂无茶砖数据
                </td>
              </tr>
            ) : (
              bricks.map((brick) => {
                const qualityInfo = getQualityLevelInfo(brick.quality_level);
                const stageInfo = getStageInfo(brick.current_stage);
                return (
                  <tr key={brick.id}>
                    <td className="brick-number-cell">
                      <Link to={`/tea-bricks/${brick.id}`}>
                        {brick.brick_number}
                      </Link>
                    </td>
                    <td>{brick.batch_number}</td>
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
                      <div className="action-buttons">
                        <Link
                          to={`/tea-bricks/${brick.id}`}
                          className="btn btn-sm btn-info"
                        >
                          详情
                        </Link>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(brick.id)}
                        >
                          删除
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="table-footer">
        <span>共 {bricks.length} 条记录</span>
      </div>
    </div>
  );
};

export default TeaBricks;
