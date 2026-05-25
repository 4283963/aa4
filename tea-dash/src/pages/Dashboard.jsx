import React, { useState, useEffect } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { teaApi } from '../services/api';
import { getQualityLevelInfo, getStageInfo } from '../utils/format';
import '../styles/dashboard.css';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [bricks, setBricks] = useState([]);
  const [environmentStatus, setEnvironmentStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [togglingRoom, setTogglingRoom] = useState(null);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadEnvironmentStatus, 10000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [statsRes, bricksRes, envRes] = await Promise.all([
        teaApi.getDashboardStats(),
        teaApi.getTeaBricks(),
        teaApi.getEnvironmentStatus(),
      ]);
      setStats(statsRes.data);
      setBricks(bricksRes.data);
      setEnvironmentStatus(envRes.data);
    } catch (error) {
      console.error('加载统计数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadEnvironmentStatus = async () => {
    try {
      const res = await teaApi.getEnvironmentStatus();
      setEnvironmentStatus(res.data);
    } catch (error) {
      console.error('加载环境状态失败:', error);
    }
  };

  const handleToggleAutoSpray = async (roomId) => {
    setTogglingRoom(roomId);
    try {
      await teaApi.toggleAutoSpray(roomId);
      await loadEnvironmentStatus();
    } catch (error) {
      console.error('切换自动喷雾失败:', error);
      alert('操作失败，请重试');
    } finally {
      setTogglingRoom(null);
    }
  };

  const handleManualSpray = async (roomId) => {
    try {
      await teaApi.triggerSpray(roomId);
      await loadEnvironmentStatus();
      alert('喷雾已启动');
    } catch (error) {
      console.error('手动喷雾失败:', error);
      alert(error.response?.data?.detail || '喷雾启动失败');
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

  const qualityData = stats
    ? Object.entries(stats.quality_distribution || {}).map(([level, count]) => ({
        name: getQualityLevelInfo(level).label,
        value: count,
        color: getQualityLevelInfo(level).color,
      }))
    : [];

  const stageData = stats
    ? Object.entries(stats.stage_distribution || {}).map(([stage, count]) => ({
        name: getStageInfo(stage).label,
        value: count,
      }))
    : [];

  return (
    <div className="dashboard">
      <h1 className="page-title">数据概览</h1>

      {environmentStatus && (
        <div className="environment-section">
          <h3 className="section-title">烘房环境监控</h3>
          <div className="environment-grid">
            {environmentStatus.drying_rooms.map((room) => {
              const lowHumidity = room.humidity < environmentStatus.humidity_threshold;
              const slowGrowth = environmentStatus.slow_growth_count > 0;
              const needsAttention = lowHumidity && slowGrowth;

              return (
                <div
                  key={room.id}
                  className={`environment-card ${
                    room.humidifier_status === 'on' ? 'environment-card-active' : ''
                  } ${needsAttention ? 'environment-card-warning' : ''}`}
                >
                  <div className="environment-header">
                    <h4 className="room-name">{room.name}</h4>
                    <span
                      className={`humidifier-status ${
                        room.humidifier_status === 'on' ? 'status-on' : 'status-off'
                      }`}
                    >
                      {room.humidifier_status === 'on' ? '💧 喷雾中' : '💨 待机'}
                    </span>
                  </div>

                  <div className="environment-stats">
                    <div className="env-stat">
                      <span className="env-label">湿度</span>
                      <span className={`env-value ${lowHumidity ? 'env-value-warning' : ''}`}>
                        {room.humidity.toFixed(1)}%
                      </span>
                    </div>
                    <div className="env-stat">
                      <span className="env-label">温度</span>
                      <span className="env-value">{room.temperature.toFixed(1)}°C</span>
                    </div>
                  </div>

                  {needsAttention && (
                    <div className="alert-banner">
                      ⚠️ 湿度偏低，金花生长缓慢
                    </div>
                  )}

                  <div className="environment-actions">
                    <button
                      className={`auto-spray-switch ${
                        room.auto_spray_enabled ? 'switch-on' : 'switch-off'
                      }`}
                      onClick={() => handleToggleAutoSpray(room.id)}
                      disabled={togglingRoom === room.id}
                    >
                      <span className="switch-icon">
                        {room.auto_spray_enabled ? '🔄' : '⚙️'}
                      </span>
                      <span className="switch-text">
                        {room.auto_spray_enabled ? '自动喷雾已开启' : '一键开启自动喷雾'}
                      </span>
                    </button>

                    {room.humidifier_status === 'off' && (
                      <button
                        className="manual-spray-btn"
                        onClick={() => handleManualSpray(room.id)}
                      >
                        💦 手动喷雾
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card stat-card-primary">
          <div className="stat-icon">🧱</div>
          <div className="stat-content">
            <div className="stat-value">{stats?.total_bricks || 0}</div>
            <div className="stat-label">茶砖总数</div>
          </div>
        </div>

        <div className="stat-card stat-card-success">
          <div className="stat-icon">📷</div>
          <div className="stat-content">
            <div className="stat-value">{stats?.total_images || 0}</div>
            <div className="stat-label">检测次数</div>
          </div>
        </div>

        <div className="stat-card stat-card-warning">
          <div className="stat-icon">🔥</div>
          <div className="stat-content">
            <div className="stat-value">
              {stats?.stage_distribution?.drying || 0}
            </div>
            <div className="stat-label">烘干中</div>
          </div>
        </div>

        <div className="stat-card stat-card-info">
          <div className="stat-icon">✨</div>
          <div className="stat-content">
            <div className="stat-value">
              {stats?.stage_distribution?.flowering_completed || 0}
            </div>
            <div className="stat-label">发花完成</div>
          </div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3 className="chart-title">发花质量分布</h3>
          {qualityData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={qualityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) =>
                    `${name} ${(percent * 100).toFixed(0)}%`
                  }
                >
                  {qualityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-chart">暂无数据</div>
          )}
        </div>

        <div className="chart-card">
          <h3 className="chart-title">生产阶段分布</h3>
          {stageData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stageData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="#2196F3" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-chart">暂无数据</div>
          )}
        </div>
      </div>

      <div className="recent-bricks">
        <h3 className="section-title">最近茶砖</h3>
        <div className="bricks-list">
          {bricks.slice(0, 5).map((brick) => {
            const qualityInfo = getQualityLevelInfo(brick.quality_level);
            const stageInfo = getStageInfo(brick.current_stage);
            return (
              <div key={brick.id} className="brick-item">
                <div className="brick-info">
                  <div className="brick-number">{brick.brick_number}</div>
                  <div className="brick-batch">{brick.batch_number}</div>
                </div>
                <div className="brick-badges">
                  <span
                    className="badge"
                    style={{
                      backgroundColor: qualityInfo.bgColor,
                      color: qualityInfo.color,
                    }}
                  >
                    {qualityInfo.label}
                  </span>
                  <span
                    className="badge badge-stage"
                    style={{ backgroundColor: stageInfo.color }}
                  >
                    {stageInfo.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
