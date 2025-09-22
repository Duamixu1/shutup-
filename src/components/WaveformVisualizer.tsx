import React, { useRef, useEffect, useState } from 'react'

interface WaveformVisualizerProps {
  isListening: boolean
  currentDecibel: number
  audioData?: Float32Array
  width?: number
  height?: number
  className?: string
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
}

const WaveformVisualizer: React.FC<WaveformVisualizerProps> = ({
  isListening,
  currentDecibel,
  width = 400,
  height = 300,
  className = ''
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationRef = useRef<number>()
  const [waveOffset, setWaveOffset] = useState(0)
  const [particles, setParticles] = useState<Particle[]>([])
  const lastTimeRef = useRef<number>(0)

  // 生成波形数据
  const generateWaveData = (amplitude: number, frequency: number = 1) => {
    const points = 100
    const waveData = []
    
    for (let i = 0; i < points; i++) {
      const x = (i / points) * Math.PI * 2 * frequency
      const y = Math.sin(x + waveOffset) * amplitude
      waveData.push({ x: (i / points) * width, y: y })
    }
    
    return waveData
  }

  // 绘制波形
  const drawWaveform = (ctx: CanvasRenderingContext2D, deltaTime: number) => {
    const centerY = height / 2
    
    // 清除画布
    ctx.clearRect(0, 0, width, height)
    
    // 设置动态背景渐变
    const bgGradient = ctx.createRadialGradient(
      width / 2, height / 2, 0,
      width / 2, height / 2, width / 2
    )
    
    if (isListening) {
      const intensity = Math.min(currentDecibel / 100, 1)
      const hue = currentDecibel > 70 ? 0 : currentDecibel > 50 ? 30 : 220
      bgGradient.addColorStop(0, `hsla(${hue}, 40%, 10%, ${0.6 + intensity * 0.3})`)
      bgGradient.addColorStop(0.7, `hsla(${hue}, 30%, 8%, ${0.4 + intensity * 0.2})`)
      bgGradient.addColorStop(1, 'rgba(16, 24, 40, 0.2)')
    } else {
      bgGradient.addColorStop(0, 'rgba(16, 24, 40, 0.8)')
      bgGradient.addColorStop(1, 'rgba(16, 24, 40, 0.2)')
    }
    
    ctx.fillStyle = bgGradient
    ctx.fillRect(0, 0, width, height)
    
    if (!isListening) {
      // 静态波形
      drawStaticWave(ctx, centerY)
      return
    }
    
    // 更新和绘制粒子
    updateParticles(deltaTime)
    drawParticles(ctx)
    
    // 动态波形
    drawDynamicWaves(ctx, centerY)
    
    // 绘制环形频谱
    drawCircularSpectrum(ctx)
    
    // 阈值超标时的特殊效果
    if (currentDecibel > 70) {
      drawThresholdWarningEffect(ctx)
    }
    
    // 绘制中心分贝显示
    drawDecibelDisplay(ctx)
  }

  // 绘制静态波形
  const drawStaticWave = (ctx: CanvasRenderingContext2D, centerY: number) => {
    const amplitude = 25
    const frequency = 1.2
    
    // 多层静态波形
    const staticWaves = [
      { amplitude: amplitude * 1.0, frequency: frequency, opacity: 0.6, offset: 0 },
      { amplitude: amplitude * 0.7, frequency: frequency * 1.5, opacity: 0.4, offset: Math.PI / 3 },
      { amplitude: amplitude * 0.5, frequency: frequency * 2, opacity: 0.3, offset: Math.PI / 2 },
    ]
    
    staticWaves.forEach((wave, index) => {
      const hue = 200 + index * 20
      const gradient = ctx.createLinearGradient(0, 0, width, 0)
      gradient.addColorStop(0, `hsla(${hue}, 50%, 60%, 0)`)
      gradient.addColorStop(0.5, `hsla(${hue}, 50%, 60%, ${wave.opacity})`)
      gradient.addColorStop(1, `hsla(${hue}, 50%, 60%, 0)`)
      
      ctx.strokeStyle = gradient
      ctx.lineWidth = 2 - index * 0.3
      ctx.lineCap = 'round'
      
      // 轻微发光效果
      ctx.shadowColor = `hsl(${hue}, 50%, 70%)`
      ctx.shadowBlur = 5
      
      ctx.beginPath()
      
      for (let x = 0; x < width; x += 2) {
        const y = centerY + Math.sin((x / width) * Math.PI * 2 * wave.frequency + waveOffset * 0.3 + wave.offset) * wave.amplitude
        if (x === 0) {
          ctx.moveTo(x, y)
        } else {
          ctx.lineTo(x, y)
        }
      }
      
      ctx.stroke()
      ctx.shadowBlur = 0
    })
    
    // 绘制静态环形指示器
    const centerX = width / 2
    const radius = 100
    
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.3)'
    ctx.lineWidth = 1
    ctx.setLineDash([5, 5])
    
    ctx.beginPath()
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2)
    ctx.stroke()
    
    ctx.setLineDash([])
  }

  // 绘制动态波形
  const drawDynamicWaves = (ctx: CanvasRenderingContext2D, centerY: number) => {
    const normalizedDecibel = Math.min(currentDecibel / 100, 1)
    const baseAmplitude = 40 + normalizedDecibel * 100
    
    // 多层波形效果
    const waves = [
      { amplitude: baseAmplitude * 1.0, frequency: 1.2, opacity: 0.9, offset: 0, lineWidth: 4 },
      { amplitude: baseAmplitude * 0.7, frequency: 1.8, opacity: 0.7, offset: Math.PI / 4, lineWidth: 3 },
      { amplitude: baseAmplitude * 0.5, frequency: 2.3, opacity: 0.5, offset: Math.PI / 2, lineWidth: 2 },
      { amplitude: baseAmplitude * 0.3, frequency: 3.1, opacity: 0.3, offset: Math.PI * 0.75, lineWidth: 1.5 },
    ]
    
    waves.forEach((wave, waveIndex) => {
      const waveData = generateWaveData(wave.amplitude, wave.frequency)
      
      // 动态颜色系统
      const hue = currentDecibel > 70 ? 0 + Math.sin(waveOffset * 0.5) * 15 : 
                  currentDecibel > 50 ? 30 + Math.sin(waveOffset * 0.3) * 20 : 
                  220 + Math.sin(waveOffset * 0.2) * 30
      const saturation = 60 + normalizedDecibel * 40
      const lightness = 45 + normalizedDecibel * 25 + Math.sin(waveOffset + waveIndex) * 10
      
      // 创建复杂渐变
      const gradient = ctx.createLinearGradient(0, 0, width, 0)
      gradient.addColorStop(0, `hsla(${hue}, ${saturation}%, ${lightness}%, 0)`)
      gradient.addColorStop(0.2, `hsla(${hue + 20}, ${saturation}%, ${lightness + 10}%, ${wave.opacity * 0.3})`)
      gradient.addColorStop(0.5, `hsla(${hue}, ${saturation + 20}%, ${lightness + 15}%, ${wave.opacity})`)
      gradient.addColorStop(0.8, `hsla(${hue - 20}, ${saturation}%, ${lightness + 10}%, ${wave.opacity * 0.3})`)
      gradient.addColorStop(1, `hsla(${hue}, ${saturation}%, ${lightness}%, 0)`)
      
      ctx.strokeStyle = gradient
      ctx.lineWidth = wave.lineWidth
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      
      // 增强发光效果
      ctx.shadowColor = `hsl(${hue}, ${saturation}%, ${lightness + 20}%)`
      ctx.shadowBlur = 15 + normalizedDecibel * 30 + Math.sin(waveOffset) * 5
      
      ctx.beginPath()
      
      waveData.forEach((point, index) => {
        const dynamicOffset = Math.sin(waveOffset * 0.8 + wave.offset) * 15
        const y = centerY + point.y + dynamicOffset
        if (index === 0) {
          ctx.moveTo(point.x, y)
        } else {
          ctx.lineTo(point.x, y)
        }
      })
      
      ctx.stroke()
      
      // 重置阴影
      ctx.shadowBlur = 0
    })
  }

  // 绘制环形频谱
  const drawCircularSpectrum = (ctx: CanvasRenderingContext2D) => {
    const centerX = width / 2
    const centerY = height / 2
    const baseRadius = 130
    const barCount = 72
    const normalizedDecibel = Math.min(currentDecibel / 100, 1)
    const isOverThreshold = currentDecibel > 70
    
    for (let i = 0; i < barCount; i++) {
      const angle = (i / barCount) * Math.PI * 2 + waveOffset * 0.5
      const barHeight = (Math.random() * 0.3 + 0.7) * normalizedDecibel * (isOverThreshold ? 60 : 45) + 8
      
      // 动态半径
      const radius = baseRadius + Math.sin(waveOffset + i * 0.1) * 5
      
      const startX = centerX + Math.cos(angle) * radius
      const startY = centerY + Math.sin(angle) * radius
      const endX = centerX + Math.cos(angle) * (radius + barHeight)
      const endY = centerY + Math.sin(angle) * (radius + barHeight)
      
      // 动态颜色系统
      let baseHue = currentDecibel > 70 ? 0 : currentDecibel > 50 ? 30 : 220
      const hue = baseHue + (i / barCount) * 80 + Math.sin(waveOffset + i * 0.2) * 20
      const saturation = 70 + normalizedDecibel * 30
      const lightness = 50 + normalizedDecibel * 30
      const alpha = 0.5 + normalizedDecibel * 0.5
      
      // 阈值超标时的特殊效果
      const lineWidth = isOverThreshold ? 3 + Math.sin(waveOffset * 4 + i * 0.1) * 1 : 2
      
      ctx.strokeStyle = `hsla(${hue}, ${saturation}%, ${lightness}%, ${alpha})`
      ctx.lineWidth = lineWidth
      ctx.lineCap = 'round'
      
      // 增强发光效果
      ctx.shadowColor = `hsl(${hue}, ${saturation + 20}%, ${lightness + 20}%)`
      ctx.shadowBlur = isOverThreshold ? 12 + Math.sin(waveOffset * 3) * 4 : 8
      
      ctx.beginPath()
      ctx.moveTo(startX, startY)
      ctx.lineTo(endX, endY)
      ctx.stroke()
    }
    
    ctx.shadowBlur = 0
  }
  
  // 阈值警告特效
  const drawThresholdWarningEffect = (ctx: CanvasRenderingContext2D) => {
    const centerX = width / 2
    const centerY = height / 2
    const pulseRadius = 200 + Math.sin(waveOffset * 6) * 30
    
    // 脉冲圆环
    const pulseGradient = ctx.createRadialGradient(
      centerX, centerY, pulseRadius - 20,
      centerX, centerY, pulseRadius + 20
    )
    pulseGradient.addColorStop(0, 'rgba(255, 107, 107, 0)')
    pulseGradient.addColorStop(0.5, `rgba(255, 107, 107, ${0.3 + Math.sin(waveOffset * 4) * 0.2})`)
    pulseGradient.addColorStop(1, 'rgba(255, 107, 107, 0)')
    
    ctx.strokeStyle = pulseGradient
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(centerX, centerY, pulseRadius, 0, Math.PI * 2)
    ctx.stroke()
    
    // 闪烁边框
    const borderAlpha = 0.4 + Math.sin(waveOffset * 8) * 0.3
    ctx.strokeStyle = `rgba(255, 71, 87, ${borderAlpha})`
    ctx.lineWidth = 2
    ctx.setLineDash([10, 5])
    ctx.beginPath()
    ctx.rect(10, 10, width - 20, height - 20)
    ctx.stroke()
    ctx.setLineDash([])
  }

  // 绘制分贝显示
  const drawDecibelDisplay = (ctx: CanvasRenderingContext2D) => {
    const centerX = width / 2
    const centerY = height / 2
    
    // 动态背景圆
    const bgRadius = 70 + (isListening ? Math.sin(waveOffset) * 5 : 0)
    const bgGradient = ctx.createRadialGradient(
      centerX, centerY, 0,
      centerX, centerY, bgRadius
    )
    
    const hue = currentDecibel > 70 ? 0 + Math.sin(waveOffset * 2) * 10 : 
                currentDecibel > 50 ? 30 : 200
    
    // 阈值超标时的特殊效果
    const isOverThreshold = currentDecibel > 70
    const pulseIntensity = isOverThreshold ? 0.3 + Math.sin(waveOffset * 4) * 0.2 : 0.1
    
    bgGradient.addColorStop(0, `hsla(${hue}, 70%, 60%, ${0.9 + pulseIntensity})`)
    bgGradient.addColorStop(0.7, `hsla(${hue}, 60%, 40%, ${0.6 + pulseIntensity * 0.5})`)
    bgGradient.addColorStop(1, `hsla(${hue}, 50%, 20%, 0.1)`)
    
    ctx.fillStyle = bgGradient
    
    // 阈值超标时添加外圈警告
    if (isOverThreshold) {
      ctx.shadowColor = `hsl(${hue}, 80%, 60%)`
      ctx.shadowBlur = 20 + Math.sin(waveOffset * 3) * 10
    }
    
    ctx.beginPath()
    ctx.arc(centerX, centerY, bgRadius, 0, Math.PI * 2)
    ctx.fill()
    
    ctx.shadowBlur = 0
    
    // 绘制分贝文字
    const textColor = isOverThreshold ? '#ff6b6b' : '#ffffff'
    ctx.fillStyle = textColor
    ctx.font = `bold ${28 + (isOverThreshold ? Math.sin(waveOffset * 4) * 4 : 0)}px Arial`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    
    // 增强文字发光效果
    ctx.shadowColor = isOverThreshold ? '#ff4757' : `hsl(${hue}, 60%, 70%)`
    ctx.shadowBlur = isOverThreshold ? 15 + Math.sin(waveOffset * 3) * 5 : 8
    
    ctx.fillText(`${Math.round(currentDecibel)}`, centerX, centerY - 8)
    
    ctx.font = `${14 + (isOverThreshold ? Math.sin(waveOffset * 4) * 2 : 0)}px Arial`
    ctx.fillText('dB', centerX, centerY + 18)
    
    // 状态指示文字
    if (isListening) {
      ctx.font = '12px Arial'
      ctx.fillStyle = isOverThreshold ? '#ff9ff3' : 'rgba(255, 255, 255, 0.7)'
      ctx.shadowBlur = 5
      const statusText = isOverThreshold ? '⚠️ 超阈值' : '🎤 监听中'
      ctx.fillText(statusText, centerX, centerY + 45)
    } else {
      ctx.font = '12px Arial'
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)'
      ctx.shadowBlur = 3
      ctx.fillText('💤 待机中', centerX, centerY + 45)
    }
    
    // 重置阴影
    ctx.shadowBlur = 0
  }

  // 粒子系统
  const createParticle = (x: number, y: number): Particle => ({
    x,
    y,
    vx: (Math.random() - 0.5) * 2,
    vy: (Math.random() - 0.5) * 2,
    life: 1,
    maxLife: 60 + Math.random() * 60,
    size: 1 + Math.random() * 3
  })
  
  const updateParticles = (deltaTime: number) => {
    if (!isListening) return
    
    const normalizedDecibel = Math.min(currentDecibel / 100, 1)
    
    // 生成新粒子
    if (normalizedDecibel > 0.3 && Math.random() < normalizedDecibel * 0.1) {
      const newParticles: Particle[] = []
      for (let i = 0; i < Math.floor(normalizedDecibel * 5); i++) {
        const angle = Math.random() * Math.PI * 2
        const distance = 100 + Math.random() * 50
        const x = width / 2 + Math.cos(angle) * distance
        const y = height / 2 + Math.sin(angle) * distance
        newParticles.push(createParticle(x, y))
      }
      setParticles(prev => [...prev, ...newParticles].slice(-200)) // 限制粒子数量
    }
    
    // 更新现有粒子
    setParticles(prev => prev.map(particle => ({
      ...particle,
      x: particle.x + particle.vx,
      y: particle.y + particle.vy,
      life: particle.life - deltaTime / 1000,
      vx: particle.vx * 0.99,
      vy: particle.vy * 0.99
    })).filter(particle => particle.life > 0))
  }
  
  const drawParticles = (ctx: CanvasRenderingContext2D) => {
    particles.forEach(particle => {
      const alpha = particle.life / particle.maxLife
      const hue = currentDecibel > 70 ? 0 : currentDecibel > 50 ? 30 : 220
      
      ctx.fillStyle = `hsla(${hue}, 80%, 70%, ${alpha * 0.8})`
      ctx.shadowColor = `hsl(${hue}, 80%, 80%)`
      ctx.shadowBlur = particle.size * 2
      
      ctx.beginPath()
      ctx.arc(particle.x, particle.y, particle.size * alpha, 0, Math.PI * 2)
      ctx.fill()
    })
    
    ctx.shadowBlur = 0
  }
  
  // 动画循环
  const animate = (currentTime: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    
    const deltaTime = currentTime - lastTimeRef.current
    lastTimeRef.current = currentTime
    
    drawWaveform(ctx, deltaTime)
    
    // 更新波形偏移 - 根据音量调整速度
    const speed = isListening ? 0.08 + (currentDecibel / 100) * 0.12 : 0.02
    setWaveOffset(prev => prev + speed)
    
    animationRef.current = requestAnimationFrame(animate)
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    
    // 设置高DPI支持
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    
    const dpr = window.devicePixelRatio || 1
    canvas.width = width * dpr
    canvas.height = height * dpr
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    ctx.scale(dpr, dpr)
    
    // 开始动画
    lastTimeRef.current = performance.now()
    animate(performance.now())
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [isListening, currentDecibel, width, height])

  return (
    <div className={`relative ${className}`}>
      <canvas
        ref={canvasRef}
        className="rounded-lg"
        style={{ width: `${width}px`, height: `${height}px` }}
      />
    </div>
  )
}

export default WaveformVisualizer