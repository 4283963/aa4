import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { teaApi } from '../services/api';
import TeaBrickCard from '../components/TeaBrickCard';
import Loading from '../components/Loading';
import EmptyState from '../components/EmptyState';

const HomeScreen = ({ navigation }) => {
  const [bricks, setBricks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadBricks = async () => {
    try {
      const response = await teaApi.getTeaBricks();
      setBricks(response.data);
    } catch (error) {
      console.error('加载茶砖列表失败:', error);
      Alert.alert('错误', '加载数据失败，请重试');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadBricks();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadBricks();
  };

  const handleBrickPress = (brick) => {
    navigation.navigate('BrickDetail', { brickId: brick.id });
  };

  const handleAddBrick = () => {
    navigation.navigate('AddBrick');
  };

  const handleScan = () => {
    navigation.navigate('ScanBrick');
  };

  const renderItem = ({ item }) => (
    <TeaBrickCard brick={item} onPress={() => handleBrickPress(item)} />
  );

  if (loading) {
    return <Loading message="加载茶砖列表..." />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>黑茶金花管理</Text>
        <Text style={styles.subtitle}>智能发花监测系统</Text>
      </View>

      <View style={styles.actionButtons}>
        <TouchableOpacity style={[styles.actionButton, styles.primaryButton]} onPress={handleAddBrick}>
          <Text style={styles.actionButtonText}>+ 新建茶砖</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionButton, styles.secondaryButton]} onPress={handleScan}>
          <Text style={styles.secondaryButtonText}>📷 拍照检测</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={bricks}
        renderItem={renderItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <EmptyState
            message="暂无茶砖记录"
            actionText="新建茶砖"
            onAction={handleAddBrick}
          />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 20,
    backgroundColor: '#2196F3',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  actionButtons: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#4CAF50',
  },
  secondaryButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#2196F3',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButtonText: {
    color: '#2196F3',
    fontSize: 16,
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
    paddingTop: 0,
  },
});

export default HomeScreen;
