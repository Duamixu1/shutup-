import { useState, useEffect, useRef } from 'react'
import { AudioProcessor, type AudioAnalysisResult } from '../utils/audioProcessor'
import { SpeechRecognitionManager } from '../utils/speechRecognition'
import { SarcasticResponseGenerator } from '../utils/sarcasticResponses'
import { StorageManager } from '../utils/storage'
import WaveformVisualizer from '../components/WaveformVisualizer'

const Dashboard = () => {
  const [isListening, setIsListening] = useState(false)
  const [currentDecibel, setCurrentDecibel] = useState(0)
  const [detectedSounds, setDetectedSounds] = useState([
    { id: 'human_voice', name: '人声', decibel: 0, enabled: true, threshold: 50 },
    { id: 'keyboard', name: '键盘声', decibel: 0, enabled: true, threshold: 40 },
    { id: 'footsteps', name: '脚步声', decibel: 0, enabled: true, threshold: 45 },
    { id: 'phone_ring', name: '电话铃声', decibel: 0, enabled: true, threshold: 60 },
    { id: 'door_slam', name: '关门声', decibel: 0, enabled: true, threshold: 55 },
  ])
  const [sarcasticMessage, setSarcasticMessage] = useState('')
  const [voiceTranscript, setVoiceTranscript] = useState('')
  const [finalTranscript, setFinalTranscript] = useState('') // 监控结束后显示的最终转文字结果
  const [audioError, setAudioError] = useState('')
  const [permissionGranted, setPermissionGranted] = useState(false)
  const [lastSarcasticTime, setLastSarcasticTime] = useState(0)

  
  // 引用实例
  const audioProcessorRef = useRef<AudioProcessor | null>(null)
  const speechRecognitionRef = useRef<SpeechRecognitionManager | null>(null)
  const sarcasticGeneratorRef = useRef<SarcasticResponseGenerator | null>(null)
  const storageManagerRef = useRef<StorageManager | null>(null)

  // 初始化组件
  useEffect(() => {
    initializeComponents()
    return () => {
      cleanup()
    }
  }, [])

  const initializeComponents = async () => {
    try {
      // 初始化存储管理器
      storageManagerRef.current = StorageManager.getInstance()
      
      // 初始化戏谑回应生成器
      sarcasticGeneratorRef.current = new SarcasticResponseGenerator()
      
      // 初始化语音识别
      speechRecognitionRef.current = new SpeechRecognitionManager()
      setupSpeechRecognition()
      
      // 初始化音频处理器
      audioProcessorRef.current = new AudioProcessor()
      setupAudioProcessor()
      
      // 加载用户设置
      loadUserSettings()
      
    } catch (error) {
      console.error('初始化组件失败:', error)
      setAudioError('初始化失败，请刷新页面重试')
    }
  }

  const setupSpeechRecognition = () => {
    const speechRecognition = speechRecognitionRef.current
    if (!speechRecognition) return

    speechRecognition.onResult = (result) => {
      if (result.isFinal) {
        setVoiceTranscript(result.transcript)
        // 保存语音记录
        storageManagerRef.current?.addDetectionRecord({
          soundType: 'human_voice',
          decibel: currentDecibel,
          duration: 0, // 语音识别无法准确计算持续时间
          confidence: result.confidence,
          exceeded: currentDecibel > 60 // 基于默认阈值判断
        })
      }
    }

    speechRecognition.onVoiceAnalysis = (analysis) => {
      handleVoiceAnalysis(analysis)
    }

    speechRecognition.onError = (error) => {
      console.warn('语音识别错误:', error)
      // 不设置audioError，避免阻塞其他功能
    }
  }

  const setupAudioProcessor = () => {
    const audioProcessor = audioProcessorRef.current
    if (!audioProcessor) return

    audioProcessor.onAudioAnalysis = (result) => {
      handleAudioAnalysis(result)
    }
  }

  const handleAudioAnalysis = (result: AudioAnalysisResult) => {
    setCurrentDecibel(Math.round(result.decibel))
    
    console.log(`音频分析结果: 类型=${result.soundType}, 分贝=${result.decibel}, 置信度=${result.confidence}`);
    
    // 更新声音检测结果
    setDetectedSounds(prev => prev.map(sound => {
      // 为当前检测到的声音类型设置分贝值，其他类型保持之前的值或设为0
      const newDecibel = sound.id === result.soundType ? Math.round(result.decibel) : Math.max(0, sound.decibel - 5); // 逐渐衰减其他声音
      
      // 立即检查是否超过阈值
      if (sound.enabled && newDecibel > sound.threshold) {
        console.log(`声音 ${sound.name} 超过阈值，分贝: ${newDecibel}, 阈值: ${sound.threshold}`);
        checkThresholdAndRespond(sound.id, newDecibel);
      }
      
      return {
        ...sound,
        decibel: newDecibel
      }
    }))
    
    // 保存检测记录
    if (result.decibel > 30) { // 只保存有意义的声音
      const settings = storageManagerRef.current?.getSettings()
      const threshold = settings?.thresholds[result.soundType]?.threshold || 60
      
      storageManagerRef.current?.addDetectionRecord({
        soundType: result.soundType,
        decibel: result.decibel,
        duration: 1000, // 假设每次检测持续1秒
        confidence: result.confidence,
        exceeded: result.decibel > threshold
      })
    }
  }

  const handleVoiceAnalysis = (analysis: any) => {
    // 根据语音分析结果生成更精准的回应
    if (analysis.urgency === 'high' || analysis.volume === 'shouting') {
      const response = sarcasticGeneratorRef.current?.generateResponse(
        'human_voice',
        80 // 高音量
      )
      if (response) {
        setSarcasticMessage(response.message)
      }
    }
  }

  const checkThresholdAndRespond = (soundType: string, decibel: number) => {
    const now = Date.now()
    
    // 防抖机制：至少间隔5秒才能触发新的戏谑回应
    if (now - lastSarcasticTime < 5000) {
      const remainingCooldown = 5000 - (now - lastSarcasticTime)
      console.log(`戏谑消息冷却中，剩余时间: ${remainingCooldown}ms`)
      return
    }
    
    console.log(`声音检测: ${soundType}, 分贝: ${decibel}, 触发戏谑回应`)
    
    const response = sarcasticGeneratorRef.current?.generateResponse(soundType, decibel)
    console.log(`生成戏谑消息:`, response)
    
    if (response) {
      setSarcasticMessage(response.message)
      setLastSarcasticTime(now)
      
      console.log(`显示戏谑消息: ${response.message}`)
      
      // 2秒后自动清除消息
      setTimeout(() => {
        setSarcasticMessage('')
        console.log('清除戏谑消息')
      }, 2000)
    }
  }

  const loadUserSettings = () => {
    const settings = storageManagerRef.current?.getSettings()
    if (settings) {
      // 应用用户设置
      setDetectedSounds(prev => prev.map(sound => {
        const userThreshold = settings.thresholds[sound.id]
        return userThreshold ? { ...sound, threshold: userThreshold.threshold, enabled: userThreshold.enabled } : sound
      }))
    }
  }

  const toggleListening = async () => {
    if (!isListening) {
      try {
        setAudioError('')
        
        // 请求麦克风权限
        const hasPermission = await requestMicrophonePermission()
        if (!hasPermission) {
          setAudioError('需要麦克风权限才能开始监控')
          return
        }
        
        setPermissionGranted(true)
        
        // 启动音频处理
        const audioStarted = await audioProcessorRef.current?.startMicrophoneCapture()
        if (!audioStarted) {
          setAudioError('启动音频处理失败')
          return
        }
        
        // 启动语音识别（可选功能）
        try {
          await speechRecognitionRef.current?.startListening()
        } catch (error) {
          console.warn('语音识别启动失败，但音频监控继续:', error)
        }
        
        setIsListening(true)
        
      } catch (error) {
        console.error('启动监控失败:', error)
        setAudioError('启动监控失败，请检查麦克风权限')
      }
    } else {
      // 停止监控
      audioProcessorRef.current?.stopCapture()
      speechRecognitionRef.current?.stopListening()
      setIsListening(false)
      setCurrentDecibel(0)
      // 将当前转文字结果保存为最终结果
      if (voiceTranscript) {
        setFinalTranscript(voiceTranscript)
      }
      setVoiceTranscript('')
    }
  }

  const requestMicrophonePermission = async (): Promise<boolean> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach(track => track.stop())
      return true
    } catch (error) {
      console.error('麦克风权限请求失败:', error)
      return false
    }
  }

  // 测试戏谑消息功能
  const testSarcasticMessage = () => {
    const testMessages = [
      '哇，这声音真是震撼人心呢！',
      '请问您是在进行音响测试吗？',
      '这分贝数，隔壁都能听到了吧？',
      '建议您考虑一下邻居的感受哦～'
    ];
    const randomMessage = testMessages[Math.floor(Math.random() * testMessages.length)];
    setSarcasticMessage(randomMessage);
    console.log(`测试戏谑消息: ${randomMessage}`);
    
    // 2秒后清除消息
    setTimeout(() => {
      setSarcasticMessage('');
      console.log('清除测试戏谑消息');
    }, 2000);
  };

  const cleanup = () => {
    audioProcessorRef.current?.stopCapture()
    speechRecognitionRef.current?.dispose()
    sarcasticGeneratorRef.current = null
  }

  return (
    <div className="space-y-6">
      {/* 错误提示 */}
      {audioError && (
        <div className="bg-red-900 border border-red-600 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <span className="text-red-400 mr-2">⚠️</span>
            <span className="text-red-100">{audioError}</span>
          </div>
        </div>
      )}

      {/* 实时监控面板 */}
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white">实时监控面板</h2>
          <div className="flex items-center space-x-4">
            {permissionGranted && (
              <span className="text-green-400 text-sm flex items-center">
                <span className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse"></span>
                麦克风已授权
              </span>
            )}
            <button
              onClick={toggleListening}
              disabled={!!audioError}
              className={`px-6 py-3 rounded-lg font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                isListening
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-accent-600 hover:bg-accent-700 text-white'
              }`}
            >
              {isListening ? '🛑 停止监控' : '▶️ 开始监控'}
            </button>
            
            <button
              onClick={testSarcasticMessage}
              className="px-6 py-3 rounded-lg font-medium bg-purple-500 hover:bg-purple-600 text-white transition-all duration-200"
            >
              嘲讽模式
            </button>
          </div>
        </div>
        
        {/* 波形可视化显示 */}
        <div className="flex items-center justify-center mb-8">
          <WaveformVisualizer
            isListening={isListening}
            currentDecibel={currentDecibel}
            width={384}
            height={384}
            className="border-2 border-gray-600 rounded-lg overflow-hidden"
          />
        </div>

        {/* 实时声源标签和转文字区域 */}
        <div className="space-y-4 mb-6">
          {/* 实时声源标签 */}
          <div className="bg-gray-800 border border-gray-600 rounded-lg p-4">
            <h4 className="text-gray-300 font-medium mb-3 flex items-center">
              <span className="mr-2">🔊</span>
              实时声源识别
            </h4>
            <div className="flex flex-wrap gap-2">
              {isListening ? (
                detectedSounds.filter(sound => sound.decibel > 15).length > 0 ? (
                  detectedSounds
                    .filter(sound => sound.decibel > 15)
                    .map((sound) => {
                      const isOverThreshold = sound.decibel > sound.threshold
                      return (
                        <div
                          key={sound.id}
                          className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-300 ${
                            isOverThreshold
                              ? 'bg-red-500 text-white shadow-lg shadow-red-500/30 animate-pulse'
                              : 'bg-accent-500 text-white shadow-md'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full mr-2 ${
                            isOverThreshold ? 'bg-white animate-ping' : 'bg-white/80'
                          }`}></span>
                          {sound.name}
                          <span className="ml-2 text-xs opacity-90">
                            {sound.decibel.toFixed(0)}dB
                          </span>
                        </div>
                      )
                    })
                ) : (
                  <div className="text-gray-400 text-sm italic flex items-center">
                    <span className="w-2 h-2 bg-gray-500 rounded-full mr-2 animate-pulse"></span>
                    监听中，暂无声源检测...
                  </div>
                )
              ) : (
                <div className="text-gray-500 text-sm flex items-center">
                  <span className="w-2 h-2 bg-gray-600 rounded-full mr-2"></span>
                  请启动监控以开始声源识别
                </div>
              )}
            </div>
          </div>

          {/* 语音转文字区域 - 监控结束后显示 */}
          <div className="bg-gradient-to-br from-blue-900/50 to-purple-900/50 border border-blue-600/50 rounded-lg p-4">
            <h4 className="text-blue-300 font-medium mb-3 flex items-center">
              <span className="mr-2">💬</span>
              语音转文字结果
            </h4>
            <div className="min-h-[60px] bg-black/30 rounded-lg p-3 border border-blue-500/30">
              {isListening ? (
                <div className="flex items-center justify-center h-full text-blue-300/60 text-sm">
                  <div className="flex items-center space-x-2">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                      <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                    </div>
                    <span>监控中，结果将在停止后显示...</span>
                  </div>
                </div>
              ) : finalTranscript ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-blue-400 flex items-center">
                      <span className="w-2 h-2 bg-green-400 rounded-full mr-2"></span>
                      监控结束
                    </span>
                    <span className="text-xs text-gray-400">
                      {new Date().toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-blue-100 leading-relaxed">{finalTranscript}</p>
                  <button
                    onClick={() => setFinalTranscript('')}
                    className="text-xs text-blue-400 hover:text-blue-300 underline"
                  >
                    清除结果
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-400 text-sm">
                  <span>启动监控并说话，结果将在停止监控后显示</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 语音识别结果 */}
        {voiceTranscript && (
          <div className="bg-blue-900 border border-blue-600 rounded-lg p-4 mb-4">
            <h4 className="text-blue-400 font-medium mb-2">🎤 语音识别</h4>
            <p className="text-blue-100 text-sm">{voiceTranscript}</p>
          </div>
        )}
      </div>

      {/* 声音识别区域 */}
      <div className="card">
        <h3 className="text-xl font-bold text-white mb-4">声音识别</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {detectedSounds.map((sound) => {
            const isOverThreshold = sound.decibel > sound.threshold
            const isActive = sound.decibel > 10
            
            return (
              <div key={sound.id} className={`rounded-lg p-4 transition-all duration-300 ${
                isOverThreshold 
                  ? 'bg-red-800 border border-red-600' 
                  : isActive 
                    ? 'bg-gray-700 border border-gray-600' 
                    : 'bg-gray-800 border border-gray-700'
              }`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center">
                    <span className={`w-2 h-2 rounded-full mr-2 ${
                      isOverThreshold ? 'bg-red-400 animate-pulse' :
                      isActive ? 'bg-accent-400' : 'bg-gray-500'
                    }`}></span>
                    <span className="font-medium text-white">{sound.name}</span>
                  </div>
                  <div className="text-right">
                    <span className={`font-bold ${
                      isOverThreshold ? 'text-red-400' :
                      isActive ? 'text-accent-400' : 'text-gray-400'
                    }`}>{sound.decibel} dB</span>
                    <div className="text-xs text-gray-500">阈值: {sound.threshold}</div>
                  </div>
                </div>
                <div className="w-full bg-gray-600 rounded-full h-2 mb-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-300 ${
                      isOverThreshold ? 'bg-red-500' :
                      isActive ? 'bg-accent-600' : 'bg-gray-500'
                    }`}
                    style={{ width: `${Math.min(sound.decibel, 100)}%` }}
                  ></div>
                </div>
                {isOverThreshold && (
                  <div className="text-xs text-red-300 flex items-center">
                    <span className="mr-1">⚠️</span>
                    超过阈值 {sound.decibel - sound.threshold} dB
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* 戏谑回怼消息 - 显眼的消息泡样式 */}
      {sarcasticMessage && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 animate-bounce">
          <div className="bg-gradient-to-r from-red-500 to-pink-500 text-white px-6 py-4 rounded-full shadow-2xl border-2 border-white/20 max-w-md">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 bg-white rounded-full animate-pulse"></div>
              <div className="flex-1">
                <div className="text-sm font-bold opacity-90">智能回怼系统</div>
                <div className="text-base font-medium">{sarcasticMessage}</div>
              </div>
              <span className="text-2xl animate-pulse">⚠️</span>
            </div>
          </div>
          {/* 消息泡尾巴 */}
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-8 border-transparent border-t-red-500"></div>
        </div>
      )}

      {/* 调试面板 */}
      {isListening && (
        <div className="bg-gray-800 text-white p-4 rounded-lg">
          <h3 className="text-lg font-medium mb-3 flex items-center gap-2">
            <span>🔍</span>
            调试信息
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <p><span className="text-blue-400">监控状态:</span> {isListening ? '运行中' : '已停止'}</p>
              <p><span className="text-blue-400">当前分贝:</span> {currentDecibel.toFixed(1)} dB</p>
              <p><span className="text-blue-400">最后戏谑时间:</span> {lastSarcasticTime ? new Date(lastSarcasticTime).toLocaleTimeString() : '无'}</p>
            </div>
            <div>
              <p className="text-blue-400 mb-2">检测到的声音:</p>
              {detectedSounds.filter(sound => sound.decibel > 10).length > 0 ? (
                detectedSounds.filter(sound => sound.decibel > 10).map((sound) => (
                  <p key={sound.id} className="ml-2">
                    {sound.name}: {sound.decibel.toFixed(1)} dB
                  </p>
                ))
              ) : (
                <p className="ml-2 text-gray-400">暂无检测</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard