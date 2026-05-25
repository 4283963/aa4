import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'react-native';

import HomeScreen from './src/screens/HomeScreen';
import AddBrickScreen from './src/screens/AddBrickScreen';
import BrickDetailScreen from './src/screens/BrickDetailScreen';
import ScanBrickScreen from './src/screens/ScanBrickScreen';

const Stack = createNativeStackNavigator();

const App = () => {
  return (
    <NavigationContainer>
      <StatusBar barStyle="light-content" backgroundColor="#2196F3" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: '#2196F3',
          },
          headerTintColor: '#fff',
          headerTitleStyle: {
            fontWeight: '600',
          },
        }}
      >
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="AddBrick"
          component={AddBrickScreen}
          options={{ title: '新建茶砖' }}
        />
        <Stack.Screen
          name="BrickDetail"
          component={BrickDetailScreen}
          options={{ title: '茶砖详情' }}
        />
        <Stack.Screen
          name="ScanBrick"
          component={ScanBrickScreen}
          options={{ title: '拍照检测' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default App;
