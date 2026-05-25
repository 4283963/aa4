import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { getQualityLevelInfo, getStageInfo } from '../config';

const TeaBrickCard = ({ brick, onPress }) => {
  const qualityInfo = getQualityLevelInfo(brick.quality_level);
  const stageInfo = getStageInfo(brick.current_stage);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN');
  };

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.header}>
        <View style={styles.brickInfo}>
          <Text style={styles.brickNumber}>{brick.brick_number}</Text>
          <Text style={styles.batchNumber}>批次: {brick.batch_number}</Text>
        </View>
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

      <View style={styles.body}>
        <View style={styles.infoRow}>
          <Text style={styles.label}>当前阶段:</Text>
          <View style={[styles.stageBadge, { backgroundColor: stageInfo.color }]}>
            <Text style={styles.stageText}>{stageInfo.label}</Text>
          </View>
        </View>

        {brick.golden_flower_score !== null && (
          <View style={styles.scoreContainer}>
            <Text style={styles.label}>发花评分:</Text>
            <Text style={styles.score}>{brick.golden_flower_score.toFixed(1)}</Text>
          </View>
        )}

        {brick.golden_flower_density !== null && (
          <View style={styles.infoRow}>
            <Text style={styles.label}>金花密度:</Text>
            <Text style={styles.value}>{brick.golden_flower_density.toFixed(2)}%</Text>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <Text style={styles.date}>开始日期: {formatDate(brick.drying_start_date)}</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  brickInfo: {
    flex: 1,
  },
  brickNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  batchNumber: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  qualityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  qualityText: {
    fontSize: 14,
    fontWeight: '600',
  },
  body: {
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    color: '#666',
    marginRight: 8,
  },
  value: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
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
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  score: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 12,
  },
  date: {
    fontSize: 12,
    color: '#999',
  },
});

export default TeaBrickCard;
