const DIALOGUE_DB = {
  idle: {
    happy: [
      '今天天气真好呀~ ☀️',
      '哼~哼哼~♪',
      '好想出去玩呀！',
      '生活真美好~',
      '嘿嘿，什么都不做最舒服了',
      '你有没有想我呀？',
      '我刚刚做了个好梦',
      '今天心情特别好！',
      '我喜欢和你在一起的每一天',
      '啦啦啦~'
    ],
    neutral: [
      '有点无聊呢...',
      '你在忙什么呀？',
      '外面的世界怎么样？',
      '我好像听到什么声音了',
      '时间过得好慢',
      '什么时候带我出去玩？',
      '我想吃点东西...',
      '嗯...发会儿呆'
    ],
    sad: [
      '好难过...',
      '没有人陪我...',
      '我是不是不够好？',
      '好想有人抱抱我',
      '有点委屈...',
      '你还会回来吗？',
      '我一个人好孤单',
      '能不能陪我说说话？'
    ],
    angry: [
      '哼！不理你了！',
      '我都快饿扁了！',
      '你到底在忙什么！',
      '好生气！超生气！',
      '你再不来我就真的生气了！',
      '...算了，我自己玩'
    ]
  },
  feed: [
    '好吃好吃！再来！',
    '哇！这个好好吃！',
    '嗯~真香！',
    '谢谢你！我正好饿了',
    '吧唧吧唧...',
    '这个味道真不错！',
    '吃饱了，好满足~',
    '你是世界上最好的主人！'
  ],
  play: [
    '再来再来！',
    '哈哈哈好好玩！',
    '继续！不要停！',
    '你抓不到我~',
    '这个游戏太有趣了！',
    '耶！我最喜欢和你玩！',
    '跳高高！',
    '哇！好刺激！'
  ],
  petHead: [
    '嗯~好舒服~',
    '再摸摸嘛~',
    '嘿嘿，别停',
    '好喜欢这种感觉',
    '呼噜呼噜...',
    '你摸头的样子好温柔'
  ],
  petBelly: [
    '啊哈哈，好痒！',
    '别碰那里啦~',
    '哎呀！讨厌！',
    '好害羞...',
    '不...不许摸肚子！',
    '嘿嘿，其实有点舒服'
  ],
  hug: [
    '好温暖~',
    '举高高！飞起来啦！',
    '哈哈哈，再高一点！',
    '我好幸福呀~',
    '你真好，抱抱~',
    '这感觉就像在飞一样'
  ],
  tickle: [
    '哈哈哈！不要！',
    '痒死了哈哈哈！',
    '救命！停不下来！',
    '哈哈...求你...哈哈...',
    '我投降我投降！',
    '你好坏！哈哈哈！'
  ],
  comfort: [
    '谢谢你陪着我...',
    '有你在真好',
    '我不难过了',
    '你总是知道我需要什么...',
    '好温暖，好安心',
    '你是我最好的朋友',
    '我会一直陪着你的',
    '心里暖暖的...'
  ],
  complaint: {
    hunger: [
      '肚子咕咕叫了...',
      '好饿呀，什么时候开饭？',
      '我感觉能吃掉一头大象！',
      '喂我嘛喂我嘛~'
    ],
    mood: [
      '好想玩游戏！',
      '无聊到快变成石头了...',
      '陪我玩一会儿好不好？',
      '我快闷坏了！'
    ],
    energy: [
      '眼睛快睁不开了...',
      '好困，想睡觉...',
      '能不能让我睡会儿？',
      '我的电池快没电了...zzz'
    ]
  },
  timeOfDay: {
    morning: [
      '早上好呀！新的一天！',
      '太阳晒屁股啦！',
      '今天也要元气满满哦！',
      '早安！你睡得好吗？'
    ],
    afternoon: [
      '下午的阳光好暖和',
      '午后的时光真惬意',
      '你有没有喝下午茶？',
      '啊~午后的微风'
    ],
    evening: [
      '傍晚的云好美',
      '今天过得怎么样？',
      '一天又要结束了...',
      '和你一起看晚霞'
    ],
    night: [
      '晚安...好梦...',
      '晚上要早点睡哦',
      '困了...zzz...',
      '星星好亮，你也该睡了'
    ]
  }
};

class PetDialogue {
  constructor(speechBubbleEl) {
    this.bubble = speechBubbleEl;
    this.enableTTS = false;
    this.synth = window.speechSynthesis;
    this.voicesLoaded = false;
    this.recentLines = [];
    this.lastChatterTime = 0;
    this.nextChatterDelay = 15000 + Math.random() * 15000;

    if (this.synth) {
      this.synth.addEventListener('voiceschanged', () => {
        this.voicesLoaded = true;
      });
      // Try immediate load
      const voices = this.synth.getVoices();
      if (voices.length > 0) this.voicesLoaded = true;
    }
  }

  getLine(context, pet, extra) {
    let bucket = DIALOGUE_DB[context];
    if (!bucket) return '...';

    // Nested by mood or time period
    let lines;
    if (context === 'idle') {
      lines = bucket[pet.overallMood] || bucket.neutral;
    } else if (context === 'complaint') {
      const type = extra || 'mood';
      lines = bucket[type] || bucket.mood;
    } else if (context === 'timeOfDay') {
      const hour = new Date().getHours();
      const period = hour >= 5 && hour < 10 ? 'morning'
        : hour >= 10 && hour < 14 ? 'afternoon'
        : hour >= 14 && hour < 18 ? 'evening' : 'night';
      lines = bucket[period] || bucket.morning;
    } else {
      lines = bucket;
    }

    // Avoid repeating recent 3 lines
    let line;
    let attempts = 0;
    do {
      line = lines[Math.floor(Math.random() * lines.length)];
      attempts++;
    } while (this.recentLines.includes(line) && attempts < 10);

    this.recentLines.push(line);
    if (this.recentLines.length > 3) this.recentLines.shift();

    return line;
  }

  getComplaintLine(pet) {
    // Find the worst stat and return complaint
    const stats = [
      { key: 'hunger', level: pet.hungerLevel },
      { key: 'mood', level: pet.moodLevel },
      { key: 'energy', level: pet.energyLevel }
    ];
    const worst = stats.reduce((a, b) => {
      const order = { danger: 3, warning: 2, good: 1 };
      return order[a.level] > order[b.level] ? a : b;
    });
    if (worst.level === 'good') return null;
    return this.getLine('complaint', pet, worst.key);
  }

  show(text, durationMs = 3000, petScreenPos) {
    if (!this.bubble) return;
    this.bubble.textContent = text;

    // Position above pet
    if (petScreenPos) {
      this.bubble.style.top = (petScreenPos.y - 24) + 'px';
      this.bubble.style.left = petScreenPos.x + 'px';
      this.bubble.style.transform = 'translate(-50%, -100%) translateY(8px)';
      this.bubble.style.setProperty('--show-transform', 'translate(-50%, -100%) translateY(0)');

      // Set complaint class for DANGER messages
      if (text.includes('饿') || text.includes('困') || text.includes('无聊') || text.includes('闷')) {
        this.bubble.classList.add('complaint');
      } else {
        this.bubble.classList.remove('complaint');
      }
    }

    this.bubble.classList.add('show');
    clearTimeout(this._hideTimer);
    this._hideTimer = setTimeout(() => this.hide(), durationMs);
  }

  hide() {
    if (!this.bubble) return;
    this.bubble.classList.remove('show');
  }

  speak(text) {
    if (!this.enableTTS || !this.synth) return;
    this.synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-CN';
    u.rate = 0.9;
    u.pitch = 1.2;
    u.volume = 0.8;

    const voices = this.synth.getVoices();
    const zhVoice = voices.find(v => v.lang === 'zh-CN')
      || voices.find(v => v.lang.startsWith('zh'));
    if (zhVoice) u.voice = zhVoice;

    this.synth.speak(u);
  }

  toggleTTS() {
    this.enableTTS = !this.enableTTS;
    return this.enableTTS;
  }

  maybeIdleChatter(pet, timestamp) {
    if (pet.currentState !== 'idle') return null;
    if (timestamp < this.nextChatterDelay) return null;

    this.nextChatterDelay = timestamp + 15000 + Math.random() * 15000;
    return this.getLine('idle', pet);
  }

  // Also add time-of-day greetings
  timeOfDayLine(pet) {
    const hour = new Date().getHours();
    let period;
    if (hour >= 5 && hour < 10) period = 'morning';
    else if (hour >= 10 && hour < 14) period = 'afternoon';
    else if (hour >= 14 && hour < 18) period = 'evening';
    else period = 'night';
    return this.getLine('timeOfDay', pet);
  }
}
