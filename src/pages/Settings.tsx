import { useState, useEffect } from 'react'
import { StorageManager } from '../utils/storage'

import { SarcasticResponseGenerator } from '../utils/sarcasticResponses'
import type { UserSettings } from '../utils/storage'

const Settings = () => {
  const [audioSource, setAudioSource] = useState<'microphone' | 'file'>('microphone')
  const [sensitivity, setSensitivity] = useState(50)
  const [sampleRate, setSampleRate] = useState(44100)
  const [updateFrequency, setUpdateFrequency] = useState(1000)
  const [fftSize, setFftSize] = useState(2048)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [responseStyle, setResponseStyle] = useState<'mild' | 'moderate' | 'intense'>('moderate')
  const [responseFrequency, setResponseFrequency] = useState<'always' | 'moderate' | 'rare'>('moderate')
  const [microphonePermission, setMicrophonePermission] = useState<'granted' | 'denied' | 'prompt'>('prompt')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [settings, setSettings] = useState<UserSettings | null>(null)

  const storageManager = StorageManager.getInstance()
  const responseGenerator = new SarcasticResponseGenerator()

  useEffect(() => {
    loadSettings()
    checkMicrophonePermission()
  }, [])

  const loadSettings = () => {
    try {
      const userSettings = storageManager.getSettings()
      if (userSettings) {
        setSettings(userSettings)
        setSensitivity(userSettings.sensitivity)
        setSampleRate(userSettings.sampleRate)
        setUpdateFrequency(userSettings.updateFrequency)
        setFftSize(userSettings.fftSize)
        setResponseStyle(userSettings.responseIntensity)
        setAudioSource(userSettings.audioSource)
      }
    } catch (error) {
      console.error('加载设置失败:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const checkMicrophonePermission = async () => {
    try {
      const result = await navigator.permissions.query({ name: 'microphone' as PermissionName })
      setMicrophonePermission(result.state as 'granted' | 'denied' | 'prompt')
      
      result.addEventListener('change', () => {
        setMicrophonePermission(result.state as 'granted' | 'denied' | 'prompt')
      })
    } catch (error) {
      console.error('检查麦克风权限失败:', error)
    }
  }

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file && file.type.startsWith('audio/')) {
      setSelectedFile(file)
      setAudioSource('file')
    }
  }

  const requestMicrophonePermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach(track => track.stop())
      setMicrophonePermission('granted')
      alert('麦克风权限已获取！')
    } catch (error) {
      setMicrophonePermission('denied')
      alert('无法获取麦克风权限，请检查浏览器设置')
    }
  }

  const saveSettings = async () => {
    setIsSaving(true)
    try {
      const newSettings: UserSettings = {
        audioSource,
        sensitivity,
        sampleRate,
        updateFrequency,
        fftSize,
        responseIntensity: responseStyle,
        globalVolumeThreshold: settings?.globalVolumeThreshold || 60,
        thresholds: settings?.thresholds || {
          human_voice: { threshold: 60, enabled: true },
          keyboard: { threshold: 50, enabled: true },
          footsteps: { threshold: 55, enabled: true },
          phone_ring: { threshold: 70, enabled: true },
          door_slam: { threshold: 65, enabled: true }
        },
        enabledCategories: settings?.enabledCategories || ['human_voice', 'keyboard', 'footsteps', 'phone_ring', 'door_slam'],
        language: settings?.language || 'zh-CN',
        cooldownPeriod: settings?.cooldownPeriod || 5000
      }
      
      storageManager.saveSettings(newSettings)
      setSettings(newSettings)
      
      // 更新回应生成器设置
      responseGenerator.updateResponseIntensity(responseStyle)
      
      alert('设置已保存！')
    } catch (error) {
      console.error('保存设置失败:', error)
      alert('保存设置失败，请重试')
    } finally {
      setIsSaving(false)
    }
  }

  const resetToDefault = () => {
    if (confirm('确定要重置所有设置为默认值吗？')) {
      setAudioSource('microphone')
      setSensitivity(50)
      setSampleRate(44100)
      setUpdateFrequency(1000)
      setFftSize(2048)
      setResponseStyle('moderate')
      setResponseFrequency('moderate')
      setSelectedFile(null)
    }
  }



  const getPreviewResponse = () => {
    const responses = {
      mild: "有人在说话呢，声音稍微大了一点点哦 😊",
      moderate: "又有人在开会了？声音大得像在广场演讲 🎤",
      intense: "拜托！你们这是在开演唱会吗？！声音大得我耳朵都要聋了！😤"
    }
    return responses[responseStyle]
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent-500"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 音频输入设置 */}
      <div className="card">
        <h2 className="text-2xl font-bold text-white mb-6">音频输入设置</h2>
        
        <div className="space-y-6">
          {/* 输入源选择 */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-3">
              音频输入源
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div
                className={`p-4 rounded-lg border-2 cursor-pointer transition-colors duration-200 ${
                  audioSource === 'microphone'
                    ? 'border-accent-600 bg-accent-900/20'
                    : 'border-gray-600 bg-gray-700 hover:border-gray-500'
                }`}
                onClick={() => setAudioSource('microphone')}
              >
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">🎤</span>
                  <div>
                    <h3 className="font-medium text-white">麦克风</h3>
                    <p className="text-sm text-gray-400">实时音频采集</p>
                  </div>
                </div>
              </div>
              
              <div
                className={`p-4 rounded-lg border-2 cursor-pointer transition-colors duration-200 ${
                  audioSource === 'file'
                    ? 'border-accent-600 bg-accent-900/20'
                    : 'border-gray-600 bg-gray-700 hover:border-gray-500'
                }`}
                onClick={() => setAudioSource('file')}
              >
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">📁</span>
                  <div>
                    <h3 className="font-medium text-white">音频文件</h3>
                    <p className="text-sm text-gray-400">上传音频文件分析</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 麦克风设置 */}
          {audioSource === 'microphone' && (
            <div className={`rounded-lg p-4 ${
              microphonePermission === 'granted' ? 'bg-green-800' : 
              microphonePermission === 'denied' ? 'bg-red-800' : 'bg-gray-700'
            }`}>
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-medium text-white">
                  {microphonePermission === 'granted' ? '✅ 麦克风权限已获取' :
                   microphonePermission === 'denied' ? '❌ 麦克风权限被拒绝' :
                   '麦克风权限'}
                </h4>
                {microphonePermission !== 'granted' && (
                  <button
                    onClick={requestMicrophonePermission}
                    className="btn-primary"
                  >
                    {microphonePermission === 'denied' ? '重新获取权限' : '获取权限'}
                  </button>
                )}
              </div>
              <p className="text-sm text-gray-400">
                {microphonePermission === 'granted' ? 
                  '麦克风权限已就绪，可以进行实时音频监控' :
                  '需要获取麦克风权限才能进行实时音频监控'
                }
              </p>
            </div>
          )}

          {/* 文件上传 */}
          {audioSource === 'file' && (
            <div className="bg-gray-700 rounded-lg p-4">
              <div className="border-2 border-dashed border-gray-500 rounded-lg p-6 text-center">
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="audio-upload"
                />
                <label htmlFor="audio-upload" className="cursor-pointer">
                  <div className="space-y-2">
                    <span className="text-4xl">🎵</span>
                    <p className="text-white font-medium">
                      {selectedFile ? selectedFile.name : '点击上传音频文件'}
                    </p>
                    <p className="text-sm text-gray-400">
                      支持 MP3, WAV, M4A 等格式
                    </p>
                  </div>
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 参数调节 */}
      <div className="card">
        <h3 className="text-xl font-bold text-white mb-6">参数调节</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* 灵敏度 */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              检测灵敏度: {sensitivity}%
            </label>
            <input
              type="range"
              min="10"
              max="100"
              value={sensitivity}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSensitivity(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>低敏感</span>
              <span>高敏感</span>
            </div>
          </div>

          {/* 采样率 */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              采样率
            </label>
            <select
              value={sampleRate}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setSampleRate(parseInt(e.target.value))}
              className="w-full bg-gray-600 border border-gray-500 text-white rounded-lg px-3 py-2"
            >
              <option value={22050}>22.05 kHz</option>
              <option value={44100}>44.1 kHz (推荐)</option>
              <option value={48000}>48 kHz</option>
              <option value={96000}>96 kHz</option>
            </select>
          </div>

          {/* 更新频率 */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              更新频率: {updateFrequency}ms
            </label>
            <input
              type="range"
              min="100"
              max="2000"
              step="100"
              value={updateFrequency}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setUpdateFrequency(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>快速</span>
              <span>慢速</span>
            </div>
          </div>

          {/* FFT 大小 */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              频谱分析精度
            </label>
            <select
              value={fftSize}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setFftSize(parseInt(e.target.value))}
              className="w-full bg-gray-600 border border-gray-500 text-white rounded-lg px-3 py-2"
            >
              <option value={512}>512 (快速)</option>
              <option value={1024}>1024 (平衡)</option>
              <option value={2048}>2048 (精确)</option>
              <option value={4096}>4096 (高精度)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 语言风格设置 */}
      <div className="card">
        <h3 className="text-xl font-bold text-white mb-6">戏谑回应设置</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              回应风格
            </label>
            <div className="space-y-2">
              {[
                { value: 'mild', label: '温和友善 😊', desc: '轻松幽默，不会冒犯' },
                { value: 'moderate', label: '适中调侃 😏', desc: '略带讽刺，但不过分' },
                { value: 'intense', label: '激烈吐槽 😤', desc: '直接犀利，毫不留情' }
              ].map((style) => (
                <label key={style.value} className="flex items-center space-x-3 p-3 bg-gray-700 rounded-lg cursor-pointer hover:bg-gray-600">
                  <input
                    type="radio"
                    name="responseStyle"
                    value={style.value}
                    checked={responseStyle === style.value}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setResponseStyle(e.target.value as 'mild' | 'moderate' | 'intense')}
                    className="text-accent-600"
                  />
                  <div>
                    <div className="text-white font-medium">{style.label}</div>
                    <div className="text-sm text-gray-400">{style.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              回应频率
            </label>
            <select
              value={responseFrequency}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setResponseFrequency(e.target.value as 'always' | 'moderate' | 'rare')}
              className="w-full bg-gray-600 border border-gray-500 text-white rounded-lg px-3 py-2 mb-4"
            >
              <option value="always">每次超阈值都回应</option>
              <option value="moderate">适度回应 (30秒间隔)</option>
              <option value="rare">偶尔回应 (2分钟间隔)</option>
            </select>
            
            <div className="bg-gray-700 rounded-lg p-3">
              <h4 className="text-sm font-medium text-gray-300 mb-2">预览示例</h4>
              <div className="bg-yellow-800 rounded p-2 text-yellow-100 text-sm">
                {getPreviewResponse()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 保存设置 */}
      <div className="flex justify-end space-x-4">
        <button
          onClick={resetToDefault}
          className="btn-secondary"
        >
          重置默认
        </button>
        <button
          onClick={saveSettings}
          disabled={isSaving}
          className="btn-primary"
        >
          {isSaving ? '保存中...' : '保存设置'}
        </button>
      </div>
    </div>
  )
}

export default Settings