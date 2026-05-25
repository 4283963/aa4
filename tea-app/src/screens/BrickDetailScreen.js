import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { teaApi } from '../services/api';
import { getQualityLevelInfo, getStageInfo } from '../config';
import Loading from '../components/Loading';

const BrickDetailScreen = ({ route, navigation }) => {
  const { brickId } = route.params;
  const [brick, setBrick] = useState(null);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [brickRes, imagesRes] = await Promise.all([
        teaApi.getTeaBrick(brickId),
        teaApi.getBrickImages(brickId),
      ]);
      setBrick(brickRes.data);
      setImages(imagesRes.data);
    } catch (error) {
      console.error('加载茶砖详情失败:', error);
      Alert.alert('错误', '加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [brickId]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN');
  };

  const handleAnalyze = () => {
    navigation.navigate('ScanBrick', { brickId });
  };

  const handleDelete = () => {
    Alert.alert('确认删除', '确定要删除这个茶砖吗？所有相关数据将被清除。', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          try {
            await teaApi.deleteTeaBrick(brickId);
            Alert.alert('成功', '茶砖已删除', [
              { text: '确定', onPress: () => navigation.goBack() },
            ]);
          } catch (error) {
            Alert.alert('错误', '删除失败');
          }
        },
      },
    ]);
  };

  if (loading) {
    return <Loading message="加载茶砖详情..." />;
  }

  if (!brick) {
    return (
      <View style={styles.container}>
        <Text>茶砖不存在</Text>
      </View>
    );
  }

  const qualityInfo = getQualityLevelInfo(brick.quality_level);
  const stageInfo = getStageInfo(brick.current_stage);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.brickNumber}>{brick.brick_number}</Text>
        <Text style={styles.batchNumber}>批次: {brick.batch_number}</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.qualitySection}>
          <Text style={styles.sectionTitle}>发花质量</Text>
          <View
            style={[
              styles.qualityBadge,
              { backgroundColor: qualityInfo.bgColor },
            ]}
          >
            <Text style={[styles.qualityText, { color: qualityInfo.color }]}>
              {qualityInfo.label}
            </Text>
          </View>
        </View>

        <View style={styles.infoSection}>
          <View style={styles.infoRow}>
            <Text style={styles.label}>当前阶段</Text>
            <View style={[styles.stageBadge, { backgroundColor: stageInfo.color }]}>
              <Text style={styles.stageText}>{stageInfo.label}</Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.label}>发花评分</Text>
            <Text style={[styles.value, styles.scoreValue]}>
              {brick.golden_flower_score !== null
                ? brick.golden_flower_score.toFixed(1)
                : '-'}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.label}>金花密度</Text>
            <Text style={styles.value}>
              {brick.golden_flower_density !== null
                ? `${brick.golden_flower_density.toFixed(2)}%`
                : '-'}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.label}>开始日期</Text>
            <Text style={styles.value}>{formatDate(brick.drying_start_date)}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.label}>更新时间</Text>
            <Text style={styles.value}>{formatDate(brick.updated_at)}</Text>
          </View>
        </View>

        {brick.notes && (
          <View style={styles.notesSection}>
            <Text style={styles.sectionTitle}>备注</Text>
            <Text style={styles.notes}>{brick.notes}</Text>
          </View>
        )}
      </View>

      <View style={styles.imagesSection}>
        <Text style={styles.sectionTitle}>检测记录 ({images.length})</Text>
        {images.length === 0 ? (
          <Text style={styles.emptyText}>暂无检测记录</Text>
        ) : (
          images.map((img) => (
            <View key={img.id} style={styles.imageCard}>
              <View style={styles.imageInfo}>
                <Text style={styles.imageDate}>{formatDate(img.created_at)}</Text>
                <View style={styles.imageStats}>
                  <Text style={styles.imageStat}>
                    颗粒数: {img.flower_count}
                  </Text>
                  <Text style={styles.imageStat}>
                    密度: {img.density.toFixed(2)}%
                  </Text>
                  <Text style={styles.imageStat}>
                    评分: {img.quality_score.toFixed(1)}
                  </Text>
                </View>
                {img.analysis_details && (
                  <Text style={styles.imageAnalysis}>{img.analysis_details}</Text>
                )}
              </View>
            </View>
          ))
        )}
      </View>

      <View style={styles.actionButtons}>
        <TouchableOpacity style={styles.primaryButton} onPress={handleAnalyze}>
          <Text style={styles.primaryButtonText}>📷 拍照检测</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
          <Text style={styles.deleteButtonText}>删除茶砖</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#2196F3',
    padding: 20,
  },
  brickNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  batchNumber: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#fff',
    margin: 16,
    borderRadius: 12,
    padding: 16,
  },
  qualitySection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  qualityBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  qualityText: {
    fontSize: 16,
    fontWeight: '600',
  },
  infoSection: {
    paddingTop: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  label: {
    fontSize: 14,
    color: '#666',
  },
  value: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  scoreValue: {
    fontSize: 18,
    color: '#2196F3',
    fontWeight: 'bold',
  },
  stageBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  stageText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '600',
  },
  notesSection: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    marginTop: 16,
  },
  notes: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    lineHeight: 20,
  },
  imagesSection: {
    backgroundColor: '#fff',
    margin: 16,
    marginTop: 0,
    borderRadius: 12,
    padding: 16,
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    marginTop: 12,
    textAlign: 'center',
  },
  imageCard: {
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
  },
  imageInfo: {
    flex: 1,
  },
  imageDate: {
    fontSize: 12,
    color: '#999',
    marginBottom: 8,
  },
  imageStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  imageStat: {
    fontSize: 13,
    color: '#666',
    backgroundColor: '#fff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  imageAnalysis: {
    fontSize: 12,
    color: '#666',
    marginTop: 8,
    lineHeight: 18,
  },
  actionButtons: {
    padding: 16,
    gap: 12,
  },
  primaryButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  deleteButton: {
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F44336',
  },
  deleteButtonText: {
    color: '#F44336',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default BrickDetailScreen;
