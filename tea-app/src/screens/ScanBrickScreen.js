import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Alert,
  Platform,
  PermissionsAndroid,
  FlatList,
} from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { teaApi } from '../services/api';
import { getQualityLevelInfo } from '../config';
import Loading from '../components/Loading';

const ScanBrickScreen = ({ route, navigation }) => {
  const initialBrickId = route?.params?.brickId;
  const [brickId, setBrickId] = useState(initialBrickId || null);
  const [bricks, setBricks] = useState([]);
  const [selectedBrick, setSelectedBrick] = useState(null);
  const [imageUri, setImageUri] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    loadBricks();
  }, []);

  useEffect(() => {
    if (brickId && bricks.length > 0) {
      const brick = bricks.find((b) => b.id === brickId);
      if (brick) {
        setSelectedBrick(brick);
      }
    }
  }, [brickId, bricks]);

  const loadBricks = async () => {
    try {
      const response = await teaApi.getTeaBricks();
      setBricks(response.data);
    } catch (error) {
      console.error('加载茶砖列表失败:', error);
    }
  };

  const requestCameraPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: '相机权限',
            message: '需要访问相机来拍摄茶砖照片',
            buttonNeutral: '稍后询问',
            buttonNegative: '取消',
            buttonPositive: '确定',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    return true;
  };

  const handleTakePhoto = async () => {
    if (!selectedBrick) {
      Alert.alert('提示', '请先选择茶砖');
      return;
    }

    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      Alert.alert('权限不足', '需要相机权限才能拍照');
      return;
    }

    const result = await launchCamera({
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 1920,
      maxHeight: 1920,
    });

    if (result.didCancel) {
      return;
    }

    if (result.errorCode) {
      Alert.alert('错误', result.errorMessage || '拍照失败');
      return;
    }

    if (result.assets && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setResult(null);
    }
  };

  const handleChoosePhoto = async () => {
    if (!selectedBrick) {
      Alert.alert('提示', '请先选择茶砖');
      return;
    }

    const result = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 1920,
      maxHeight: 1920,
    });

    if (result.didCancel) {
      return;
    }

    if (result.errorCode) {
      Alert.alert('错误', result.errorMessage || '选择图片失败');
      return;
    }

    if (result.assets && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setResult(null);
    }
  };

  const handleAnalyze = async () => {
    if (!imageUri) {
      Alert.alert('提示', '请先拍摄或选择照片');
      return;
    }

    setAnalyzing(true);
    try {
      const response = await teaApi.analyzeImage(selectedBrick.id, imageUri);
      setResult(response.data);

      const updatedBricks = bricks.map((b) =>
        b.id === selectedBrick.id
          ? {
              ...b,
              golden_flower_score: response.data.quality_score,
              golden_flower_density: response.data.density,
              quality_level: response.data.quality_level,
            }
          : b
      );
      setBricks(updatedBricks);
      setSelectedBrick({
        ...selectedBrick,
        golden_flower_score: response.data.quality_score,
        golden_flower_density: response.data.density,
        quality_level: response.data.quality_level,
      });
    } catch (error) {
      console.error('分析失败:', error);
      Alert.alert('错误', '图像分析失败，请重试');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleReset = () => {
    setImageUri(null);
    setResult(null);
  };

  const renderBrickItem = ({ item }) => {
    const isSelected = selectedBrick?.id === item.id;
    const qualityInfo = getQualityLevelInfo(item.quality_level);

    return (
      <TouchableOpacity
        style={[styles.brickItem, isSelected && styles.brickItemSelected]}
        onPress={() => {
          setSelectedBrick(item);
          setImageUri(null);
          setResult(null);
        }}
      >
        <View style={styles.brickItemContent}>
          <Text style={styles.brickItemNumber}>{item.brick_number}</Text>
          <Text style={styles.brickItemBatch}>{item.batch_number}</Text>
        </View>
        <View
          style={[
            styles.brickItemBadge,
            { backgroundColor: qualityInfo.bgColor },
          ]}
        >
          <Text style={[styles.brickItemBadgeText, { color: qualityInfo.color }]}>
            {qualityInfo.label}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (analyzing) {
    return <Loading message="正在分析金花颗粒..." />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>拍照检测</Text>
        <Text style={styles.subtitle}>选择茶砖并拍摄照片进行金花分析</Text>
      </View>

      <View style={styles.brickSelector}>
        <Text style={styles.sectionTitle}>选择茶砖</Text>
        {bricks.length === 0 ? (
          <Text style={styles.emptyText}>暂无茶砖，请先创建</Text>
        ) : (
          <FlatList
            data={bricks}
            renderItem={renderBrickItem}
            keyExtractor={(item) => item.id.toString()}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.brickList}
          />
        )}
      </View>

      <View style={styles.imageContainer}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.previewImage} />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.placeholderIcon}>📷</Text>
            <Text style={styles.placeholderText}>请拍摄或选择茶砖照片</Text>
          </View>
        )}
      </View>

      <View style={styles.buttonContainer}>
        {!imageUri ? (
          <>
            <TouchableOpacity
              style={[styles.actionButton, styles.cameraButton]}
              onPress={handleTakePhoto}
              disabled={!selectedBrick}
            >
              <Text style={styles.actionButtonText}>📷 拍照</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.galleryButton]}
              onPress={handleChoosePhoto}
              disabled={!selectedBrick}
            >
              <Text style={styles.galleryButtonText}>🖼️ 从相册选择</Text>
            </TouchableOpacity>
          </>
        ) : !result ? (
          <>
            <TouchableOpacity
              style={[styles.actionButton, styles.analyzeButton]}
              onPress={handleAnalyze}
            >
              <Text style={styles.actionButtonText}>🔍 开始分析</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.resetButton]}
              onPress={handleReset}
            >
              <Text style={styles.resetButtonText}>重新选择</Text>
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity
            style={[styles.actionButton, styles.resetButton]}
            onPress={handleReset}
          >
            <Text style={styles.resetButtonText}>继续检测</Text>
          </TouchableOpacity>
        )}
      </View>

      {result && (
        <View style={styles.resultContainer}>
          <Text style={styles.resultTitle}>分析结果</Text>

          <View style={styles.resultCard}>
            <View style={styles.resultQuality}>
              <Text style={styles.resultLabel}>质量等级</Text>
              <View
                style={[
                  styles.resultBadge,
                  {
                    backgroundColor: getQualityLevelInfo(result.quality_level)
                      .bgColor,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.resultBadgeText,
                    {
                      color: getQualityLevelInfo(result.quality_level).color,
                    },
                  ]}
                >
                  {result.quality_level_text}
                </Text>
              </View>
            </View>

            <View style={styles.resultStats}>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>金花颗粒</Text>
                <Text style={styles.statValue}>{result.flower_count} 个</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>平均粒径</Text>
                <Text style={styles.statValue}>
                  {result.average_size.toFixed(1)} px
                </Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>覆盖密度</Text>
                <Text style={styles.statValue}>
                  {result.density.toFixed(2)}%
                </Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>质量评分</Text>
                <Text style={[styles.statValue, styles.scoreValue]}>
                  {result.quality_score.toFixed(1)}
                </Text>
              </View>
            </View>

            {result.analysis_details && (
              <View style={styles.resultDetails}>
                <Text style={styles.detailsTitle}>分析详情</Text>
                <Text style={styles.detailsText}>{result.analysis_details}</Text>
              </View>
            )}
          </View>
        </View>
      )}
    </View>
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
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  brickSelector: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  brickList: {
    gap: 12,
  },
  brickItem: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    marginRight: 12,
    minWidth: 120,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  brickItemSelected: {
    borderColor: '#2196F3',
    backgroundColor: '#E3F2FD',
  },
  brickItemContent: {
    marginBottom: 8,
  },
  brickItemNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  brickItemBatch: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  brickItemBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  brickItemBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    padding: 16,
  },
  imageContainer: {
    margin: 16,
    marginTop: 0,
    height: 250,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#e0e0e0',
  },
  previewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  imagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderIcon: {
    fontSize: 64,
    marginBottom: 12,
  },
  placeholderText: {
    fontSize: 16,
    color: '#999',
  },
  buttonContainer: {
    flexDirection: 'row',
    padding: 16,
    paddingTop: 0,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  cameraButton: {
    backgroundColor: '#2196F3',
  },
  galleryButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#2196F3',
  },
  analyzeButton: {
    backgroundColor: '#4CAF50',
  },
  resetButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  galleryButtonText: {
    color: '#2196F3',
    fontSize: 16,
    fontWeight: '600',
  },
  resetButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  resultContainer: {
    padding: 16,
    paddingTop: 0,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  resultCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
  },
  resultQuality: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  resultLabel: {
    fontSize: 16,
    color: '#666',
  },
  resultBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  resultBadgeText: {
    fontSize: 16,
    fontWeight: '600',
  },
  resultStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingTop: 16,
  },
  statItem: {
    width: '50%',
    paddingVertical: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  scoreValue: {
    color: '#2196F3',
  },
  resultDetails: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    marginTop: 16,
  },
  detailsTitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  detailsText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 22,
  },
});

export default ScanBrickScreen;
