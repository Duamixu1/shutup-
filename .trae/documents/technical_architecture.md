# 实时噪声雷达 - 技术架构文档

## 1. 架构设计

```mermaid
graph TD
  A[用户浏览器] --> B[React前端应用]
  B --> C[Web Audio API]
  B --> D[Web Speech API]
  B --> E[本地存储 LocalStorage]
  
  subgraph "前端层"
    B
    C
    D
    E
  end
  
  subgraph "浏览器原生API"
    C
    D
  end
```

## 2. 技术描述

- 前端：React@18 + TypeScript + Tailwind CSS + Vite
- 音频处理：Web Audio API + MediaDevices API
- 语音识别：Web Speech API (SpeechRecognition)
- 数据存储：LocalStorage (本地存储用户设置)
- 构建工具：Vite (快速开发和构建)

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 主控制台页面，实时噪声监控和声音识别 |
| /manage | 声音管理页面，配置声音类别和过滤规则 |
| /settings | 设置页面，音频输入和参数配置 |

## 4. API定义

### 4.1 核心功能接口

**音频采集接口**
```typescript
// 获取麦克风音频流
navigator.mediaDevices.getUserMedia({ audio: true })
```

**声音分析接口**
```typescript
// 音频分析器配置
interface AudioAnalyzer {
  fftSize: number;          // FFT大小，用于频谱分析
  smoothingTimeConstant: number;  // 平滑时间常数
  getByteFrequencyData(): Uint8Array;  // 获取频率数据
  getByteTimeDomainData(): Uint8Array; // 获取时域数据
}
```

**声音识别接口**
```typescript
// 语音识别配置
interface SpeechRecognition {
  continuous: boolean;      // 持续识别
  interimResults: boolean;  // 中间结果
  lang: string;            // 识别语言
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: SpeechRecognitionErrorEvent) => void;
}
```

**分贝计算接口**
```typescript
// 分贝计算函数
function calculateDecibels(audioData: Uint8Array): number {
  // RMS计算和分贝转换逻辑
}
```

**声音分类接口**
```typescript
// 声音类型定义
interface SoundType {
  id: string;
  name: string;
  threshold: number;        // 分贝阈值
  enabled: boolean;         // 是否启用检测
  frequency: number;        // 特征频率范围
}
```

## 5. 数据模型

### 5.1 数据模型定义

```mermaid
erDiagram
  SOUND_DETECTION {
    string id PK
    string type
    number decibel
    number frequency
    timestamp detected_at
  }
  
  USER_SETTINGS {
    string id PK
    json audio_config
    json threshold_settings
    json filter_rules
    timestamp updated_at
  }
  
  SOUND_HISTORY {
    string id PK
    string detection_id FK
    string processed_text
    number duration
    timestamp created_at
  }
  
  SOUND_DETECTION ||--o{ SOUND_HISTORY : generates
```

### 5.2 本地存储数据结构

**用户设置存储**
```typescript
// LocalStorage键值对
const STORAGE_KEYS = {
  USER_SETTINGS: 'noise_radar_settings',
  SOUND_HISTORY: 'noise_radar_history',
  FILTER_RULES: 'noise_radar_filters'
};

// 用户设置数据结构
interface UserSettings {
  audioConfig: {
    inputSource: 'microphone' | 'file';
    sampleRate: number;
    sensitivity: number;
  };
  thresholdSettings: {
    [soundType: string]: number;
  };
  filterRules: {
    enabledSounds: string[];
    responseStyle: 'mild' | 'moderate' | 'intense';
  };
}

// 声音历史记录
interface SoundHistory {
  id: string;
  timestamp: number;
  detectedSounds: {
    type: string;
    decibel: number;
    duration: number;
  }[];
  processedText?: string;
}
```

**初始化数据**
```typescript
// 默认声音类型配置
const DEFAULT_SOUND_TYPES: SoundType[] = [
  { id: 'human_voice', name: '人声', threshold: 60, enabled: true, frequency: 300 },
  { id: 'keyboard', name: '键盘声', threshold: 50, enabled: true, frequency: 2000 },
  { id: 'footsteps', name: '脚步声', threshold: 55, enabled: true, frequency: 100 },
  { id: 'phone_ring', name: '电话铃声', threshold: 70, enabled: true, frequency: 800 },
  { id: 'door_slam', name: '关门声', threshold: 65, enabled: true, frequency: 200 }
];

// 默认戏谑回应模板
const SARCASTIC_RESPONSES = {
  human_voice: [
    '又有人在开会了？声音大得像在广场演讲 🎤',
    '这位同学，您的声音已经突破天际了 🚀',
    '建议申请吉尼斯世界纪录：最响亮的窃窃私语 📢'
  ],
  keyboard: [
    '这是在敲键盘还是在砸核桃？🥜',
    '您的键盘是机械的，我的耳朵也快机械了 ⚙️',
    '建议给键盘装个消音器 🔇'
  ]
};
```