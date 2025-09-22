// 智能回怼功能模块
export interface SarcasticResponse {
  message: string
  intensity: 'mild' | 'moderate' | 'intense'
  soundType: string
  decibel: number
}

export interface ThresholdSettings {
  [soundType: string]: {
    threshold: number
    enabled: boolean
  }
}

// 戏谑回应库
const SARCASTIC_MESSAGES = {
  human_voice: {
    mild: [
      '有人在分享人生感悟吗？声音真是... 有感染力 🎤',
      '这位朋友的声音很有穿透力呢 😊',
      '看来有重要的事情要宣布？ 📢',
      '您的声音已经成功吸引了全场注意 👏',
      '建议考虑一下其他人的耳膜感受哦 😅'
    ],
    moderate: [
      '又有人在开会了？声音大得像在广场演讲 🎤',
      '这位同学，您的声音已经突破天际了 🚀',
      '恭喜！您已经成功唤醒了整栋楼 📯',
      '您的音量设置是不是卡在最大档了？ 🔊',
      '建议申请专利：如何用声音穿透墙壁 🏠'
    ],
    intense: [
      '建议申请吉尼斯世界纪录：最响亮的窃窃私语 📢',
      '您这是在召唤远古巨龙吗？声音都要破次元壁了 🐉',
      '恭喜解锁成就：人体扩音器 🏆',
      '您的声音已经成功干扰了附近的无线电信号 📡',
      '建议考虑转行做防空警报，效果绝佳 🚨'
    ]
  },
  keyboard: {
    mild: [
      '有人在进行激烈的键盘创作呢 ⌨️',
      '这打字速度，是在写小说吗？ 📝',
      '键盘君表示压力很大 😅',
      '听起来像是在进行打字比赛 🏃‍♂️',
      '您的手指很有节奏感呢 🎵'
    ],
    moderate: [
      '您这是在用键盘演奏交响乐吗？ 🎼',
      '键盘：我做错了什么要承受这些？ 😢',
      '建议给键盘买个保险，工伤险那种 🏥',
      '您的打字声已经盖过了背景音乐 🎶',
      '这节奏感，建议考虑转行做鼓手 🥁'
    ],
    intense: [
      '您这是在用键盘进行地质勘探吗？ ⛏️',
      '键盘：救命！有人要把我敲碎了！ 💥',
      '建议申请专利：如何用键盘制造地震 🌍',
      '您的键盘声已经成功模拟了机关枪扫射 🔫',
      '恭喜！您已经把打字升华为一门艺术 🎨'
    ]
  },
  footsteps: {
    mild: [
      '有人在进行室内马拉松训练吗？ 🏃‍♂️',
      '您的步伐很有力量感呢 👣',
      '听起来像是在练习踢踏舞 💃',
      '您走路的节奏很有特色 🎵',
      '建议考虑穿拖鞋，脚感更好哦 🩴'
    ],
    moderate: [
      '您这是在进行重力测试吗？ ⚖️',
      '楼下邻居表示收到了您的问候 📞',
      '您的脚步声已经成功传达到了地心 🌍',
      '建议考虑轻功水上漂的训练方法 🌊',
      '您走路的方式很有... 存在感 👻'
    ],
    intense: [
      '您这是在用脚进行地质勘探吗？ ⛏️',
      '恭喜！您已经成功模拟了恐龙行走 🦕',
      '建议申请专利：如何用脚步制造地震 🌋',
      '您的脚步声已经被地震监测站记录在案 📊',
      '楼下邻居以为发生了什么自然灾害 🌪️'
    ]
  },
  phone_ring: {
    mild: [
      '有重要电话要接吗？铃声很... 醒目 📞',
      '您的手机很有存在感呢 📱',
      '这铃声选择很有个性 🎵',
      '建议考虑调成震动模式哦 📳',
      '您的手机在努力刷存在感 😊'
    ],
    moderate: [
      '您的手机是不是以为自己是闹钟？ ⏰',
      '这铃声已经成功唤醒了整个办公室 🏢',
      '建议给手机配个消音器 🔇',
      '您的铃声已经成为了背景音乐 🎶',
      '手机：主人快接我，我要喊破嗓子了！ 📢'
    ],
    intense: [
      '您的手机是不是想要申请防空警报的工作？ 🚨',
      '恭喜！您的铃声已经成功干扰了附近的通讯设备 📡',
      '建议考虑把手机铃声注册为商标 ™️',
      '您的手机铃声已经被录入噪音污染数据库 📊',
      '手机：我只是想被接听，为什么要这么大声？ 😭'
    ]
  },
  door_slam: {
    mild: [
      '有人在练习关门技巧吗？ 🚪',
      '门：我又做错了什么？ 😢',
      '您关门的方式很有... 力度感 💪',
      '建议轻柔一点，门也需要温柔对待 🤗',
      '您的关门声很有节奏感呢 🎵'
    ],
    moderate: [
      '您这是在测试门的抗震能力吗？ 🏠',
      '门：救命！有人要把我震散架了！ 💥',
      '建议给门买个缓冲器，它会感谢您的 🛡️',
      '您的关门声已经成功传达到了隔壁 📢',
      '门框表示压力很大 😰'
    ],
    intense: [
      '您这是在用门进行地震模拟吗？ 🌋',
      '恭喜！您已经成功让整栋楼都知道您回来了 🏢',
      '建议申请专利：如何用关门声制造音爆 💥',
      '您的关门技术已经达到了艺术级别 🎨',
      '门：我的一生就这样结束了吗？ 👻'
    ]
  },
  unknown: {
    mild: [
      '有什么神秘的声音出现了 🤔',
      '这声音很有特色呢 🎵',
      '您在进行什么有趣的活动吗？ 😊',
      '听起来很有创意 ✨',
      '这是什么新发明的声音吗？ 🔬'
    ],
    moderate: [
      '这声音让人很好奇是什么产生的 🧐',
      '您在进行什么秘密实验吗？ 🔬',
      '这声音很有... 神秘感 👻',
      '建议解释一下这是什么声音 🤷‍♂️',
      '您成功制造了一个未知音效 🎭'
    ],
    intense: [
      '您这是在召唤什么神秘生物吗？ 👽',
      '这声音已经超出了人类理解范围 🌌',
      '建议联系科学家研究一下这个现象 🔬',
      '您成功制造了一个声学奇迹 🏆',
      '这声音让人怀疑是否有外星人造访 🛸'
    ]
  }
}

// 时间相关的回应
const TIME_BASED_MESSAGES = {
  morning: [
    '早上好！看来有人精神很好呢 ☀️',
    '晨练开始了吗？ 🏃‍♂️',
    '您的生物钟很准时呢 ⏰'
  ],
  afternoon: [
    '午后时光，适合安静一点哦 😴',
    '下午茶时间需要一点宁静 ☕',
    '您在为下午增添活力吗？ ⚡'
  ],
  evening: [
    '晚上了，邻居们要休息了 🌙',
    '夜深了，声音轻一点更好 🤫',
    '您在进行夜间活动吗？ 🦉'
  ],
  night: [
    '深夜了，请考虑一下其他人的睡眠 😴',
    '夜猫子模式开启？ 🦉',
    '您的夜生活很丰富呢 🌃'
  ]
}

export class SarcasticResponseGenerator {
  private thresholds: ThresholdSettings
  private responseIntensity: 'mild' | 'moderate' | 'intense'
  private lastResponseTime: number = 0
  private responseHistory: SarcasticResponse[] = []
  private cooldownPeriod: number = 5000 // 5秒冷却时间

  constructor(
    thresholds: ThresholdSettings = {},
    intensity: 'mild' | 'moderate' | 'intense' = 'moderate'
  ) {
    this.thresholds = {
      human_voice: { threshold: 60, enabled: true },
      keyboard: { threshold: 50, enabled: true },
      footsteps: { threshold: 55, enabled: true },
      phone_ring: { threshold: 70, enabled: true },
      door_slam: { threshold: 65, enabled: true },
      ...thresholds
    }
    this.responseIntensity = intensity
  }

  // 检查是否需要回怼
  shouldRespond(soundType: string, decibel: number): boolean {
    const now = Date.now()
    
    // 检查冷却时间
    if (now - this.lastResponseTime < this.cooldownPeriod) {
      return false
    }
    
    // 检查声音类型是否启用
    const settings = this.thresholds[soundType]
    if (!settings || !settings.enabled) {
      return false
    }
    
    // 检查是否超过阈值
    return decibel > settings.threshold
  }

  // 生成戏谑回应
  generateResponse(soundType: string, decibel: number): SarcasticResponse | null {
    if (!this.shouldRespond(soundType, decibel)) {
      return null
    }
    
    const messages = SARCASTIC_MESSAGES[soundType as keyof typeof SARCASTIC_MESSAGES] || SARCASTIC_MESSAGES.unknown
    const intensityMessages = messages[this.responseIntensity] || messages.mild
    
    // 随机选择一个回应，避免重复
    const availableMessages = intensityMessages.filter(msg => 
      !this.responseHistory.slice(-5).some(response => response.message === msg)
    )
    
    const selectedMessages = availableMessages.length > 0 ? availableMessages : intensityMessages
    const randomMessage = selectedMessages[Math.floor(Math.random() * selectedMessages.length)]
    
    // 添加时间相关的修饰
    const timeBasedMessage = this.getTimeBasedMessage()
    const finalMessage = timeBasedMessage ? `${timeBasedMessage} ${randomMessage}` : randomMessage
    
    const response: SarcasticResponse = {
      message: finalMessage,
      intensity: this.responseIntensity,
      soundType,
      decibel
    }
    
    // 更新历史记录
    this.responseHistory.push(response)
    if (this.responseHistory.length > 10) {
      this.responseHistory.shift()
    }
    
    this.lastResponseTime = Date.now()
    return response
  }

  // 获取基于时间的回应
  private getTimeBasedMessage(): string | null {
    const hour = new Date().getHours()
    let timeCategory: keyof typeof TIME_BASED_MESSAGES
    
    if (hour >= 6 && hour < 12) {
      timeCategory = 'morning'
    } else if (hour >= 12 && hour < 18) {
      timeCategory = 'afternoon'
    } else if (hour >= 18 && hour < 22) {
      timeCategory = 'evening'
    } else {
      timeCategory = 'night'
    }
    
    // 30% 概率添加时间相关的回应
    if (Math.random() < 0.3) {
      const messages = TIME_BASED_MESSAGES[timeCategory]
      return messages[Math.floor(Math.random() * messages.length)]
    }
    
    return null
  }

  // 更新阈值设置
  updateThresholds(newThresholds: Partial<ThresholdSettings>) {
    for (const key in newThresholds) {
      if (newThresholds[key]) {
        this.thresholds[key] = newThresholds[key]!
      }
    }
  }

  updateResponseIntensity(intensity: 'mild' | 'moderate' | 'intense') {
    this.responseIntensity = intensity
  }

  // 更新回应强度
  updateIntensity(intensity: 'mild' | 'moderate' | 'intense') {
    this.responseIntensity = intensity
  }

  // 获取回应历史
  getResponseHistory(): SarcasticResponse[] {
    return [...this.responseHistory]
  }

  // 清除回应历史
  clearHistory() {
    this.responseHistory = []
  }

  // 设置冷却时间
  setCooldownPeriod(milliseconds: number) {
    this.cooldownPeriod = milliseconds
  }

  // 获取当前设置
  getSettings() {
    return {
      thresholds: { ...this.thresholds },
      intensity: this.responseIntensity,
      cooldownPeriod: this.cooldownPeriod
    }
  }

  // 生成统计报告
  generateReport(): {
    totalResponses: number
    responsesByType: Record<string, number>
    responsesByIntensity: Record<string, number>
    averageDecibel: number
  } {
    const report = {
      totalResponses: this.responseHistory.length,
      responsesByType: {} as Record<string, number>,
      responsesByIntensity: {} as Record<string, number>,
      averageDecibel: 0
    }
    
    if (this.responseHistory.length === 0) {
      return report
    }
    
    let totalDecibel = 0
    
    this.responseHistory.forEach(response => {
      // 按声音类型统计
      report.responsesByType[response.soundType] = 
        (report.responsesByType[response.soundType] || 0) + 1
      
      // 按强度统计
      report.responsesByIntensity[response.intensity] = 
        (report.responsesByIntensity[response.intensity] || 0) + 1
      
      totalDecibel += response.decibel
    })
    
    report.averageDecibel = totalDecibel / this.responseHistory.length
    
    return report
  }
}