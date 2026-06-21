const express = require('express');
const cors = require('cors');
const fs = require('fs');
const crypto = require('crypto');
const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// ===== نظام الحفظ التلقائي =====
const DATA_FILE = './database.json';
function loadData() {
    if (fs.existsSync(DATA_FILE)) {
        return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    }
    return {
        users: {},
        orders: [],
        balance: 0,
        analytics: {},
        logs: [],
        ai: { freeQuestions: 10, subscriptions: [], usage: {} },
        lastExchangeRate: 1500,
        lastRateUpdate: null
    };
}
function saveData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// ===== بوتات الحماية =====
const securityBots = {
    fraudDetection: (transaction) => {
        if (transaction.amount > 500 && transaction.userType === 'new') return { suspicious: true, reason: 'مبلغ كبير من مستخدم جديد' };
        if (transaction.attempts > 5) return { suspicious: true, reason: 'محاولات دخول فاشلة متكررة' };
        return { suspicious: false };
    },
    shieldBot: { blockedIPs: [], blockIP: (ip) => { securityBots.shieldBot.blockedIPs.push(ip); }, isBlocked: (ip) => securityBots.shieldBot.blockedIPs.includes(ip) },
    monitorBot: { logs: [], logAction: (action) => { const log = { action, timestamp: new Date().toISOString() }; securityBots.monitorBot.logs.push(log); return log; } },
    wakeUpBot: { start: () => { setInterval(() => { console.log(`🔋 [بوت الاستيقاظ] نبضة حياة في: ${new Date().toISOString()}`); }, 300000); } }
};
securityBots.wakeUpBot.start();

// ===== نظام التشفير =====
const encryptionEngine = {
    encrypt: (text) => { const cipher = crypto.createCipher('aes-256-cbc', 'empire-secret-key'); let encrypted = cipher.update(text, 'utf8', 'hex'); encrypted += cipher.final('hex'); return encrypted; },
    decrypt: (text) => { const decipher = crypto.createDecipher('aes-256-cbc', 'empire-secret-key'); let decrypted = decipher.update(text, 'hex', 'utf8'); decrypted += decipher.final('utf8'); return decrypted; }
};

// ===== نظام المصادقة =====
const identityEngine = {
    generateToken: (user) => crypto.createHash('sha256').update(user + Date.now()).digest('hex'),
    verify2FA: (code, secret) => code === secret
};

// ===== نظام الدفع =====
const paymentEngine = {
    processPayment: (amount, method) => ({ success: true, transactionId: 'PAY-' + Math.floor(Math.random() * 999999) }),
    installmentPlan: (amount, months) => ({ total: amount, monthly: (amount / months).toFixed(2) })
};

// ===== نظام الذكاء الاصطناعي =====
const aiEngine = {
    freeQuestions: 10,
    subscriptions: { basic: { price: 4, questions: 500, images: 20 }, pro: { price: 8, questions: 2000, images: 50, code: true } },
    getRemainingQuestions: (username) => { const data = loadData(); if (!data.ai.usage[username]) { data.ai.usage[username] = { questions: aiEngine.freeQuestions, subscription: null }; saveData(data); } return data.ai.usage[username].questions; },
    useQuestion: (username) => { const data = loadData(); if (!data.ai.usage[username]) { data.ai.usage[username] = { questions: aiEngine.freeQuestions, subscription: null }; } if (data.ai.usage[username].questions > 0) { data.ai.usage[username].questions -= 1; saveData(data); return true; } return false; }
};

// ===== نظام AI CEO =====
const aiCEO = {
    salesAgent: (user, product) => { if (user.balance < product.price) return 'عرض خاص لك اليوم، يمكنك شراء هذا المنتج بالتقسيط على دفعتين.'; return 'هذا المنتج مثالي لك، سأقوم بتفعيله لك الآن.'; },
    marketingAgent: (userHistory) => { if (userHistory.includes('instagram')) return 'عرض خاص على خدمات إنستغرام، خصم 10% لفترة محدودة!'; return 'عرض اليوم: خصم 20% على جميع خدمات SMM!'; },
    satisfactionAgent: (order) => { return `شكراً لك على طلبك (${order.id}). نحن نقدر ثقتك بنا، ونعدك بتقديم أفضل خدمة.`; },
    promoAgent: () => { const offers = ['🔥 عرض اليوم: خصم 15% على خدمات تيك توك!', '💎 عرض خاص: اشترك في الذكاء الاصطناعي واحصل على شهر مجاني!', '🎉 عرض الأسبوع: خصم 20% على جميع خدمات SMM!']; return offers[Math.floor(Math.random() * offers.length)]; }
};

// ===== محرك سعر الصرف الذكي =====
const exchangeRateEngine = {
    defaultRate: 1500,
    fetchLiveRate: async () => {
        try {
            const response = await fetch('https://www.google.com/search?q=usd+to+iqd', {
                headers: { 'User-Agent': 'Mozilla/5.0' }
            });
            const html = await response.text();
            const match = html.match(/(\d+[,.]\d+)\s*د.ع/);
            if (match) {
                return parseFloat(match[1].replace(',', ''));
            }
            throw new Error('لم يتم العثور على السعر');
        } catch (error) {
            console.warn('⚠️ فشل جلب السعر الحيّ، استخدام السعر الافتراضي.');
            const data = loadData();
            return data.lastExchangeRate || exchangeRateEngine.defaultRate;
        }
    },
    getRate: async () => {
        const data = loadData();
        const now = Date.now();
        if (!data.lastRateUpdate || (now - data.lastRateUpdate) > 3600000) {
            const newRate = await exchangeRateEngine.fetchLiveRate();
            data.lastExchangeRate = newRate;
            data.lastRateUpdate = now;
            saveData(data);
            return newRate;
        }
        return data.lastExchangeRate;
    }
};

// ===== ربط smm.africa =====
const API_KEY = "8cde6e418351b5e0ac84ebd45b80c540872aa901331a8ea8d299720a9f878b73";
const API_URL = "https://smm.africa/api/v3";

const BLACKLIST = [
    'spanish', 'french', 'german', 'italian', 'portuguese',
    'russian', 'chinese', 'japanese', 'korean', 'hindi',
    'turkish', 'persian', 'urdu', 'indonesian', 'malay'
];

// ===== مسار اختبار الاتصال =====
app.get('/api/test-connection', async (req, res) => {
    try {
        const response = await fetch(`${API_URL}/services?key=${API_KEY}`);
        if (response.ok) {
            res.json({ status: 'success', message: '✅ الاتصال بـ smm.africa ناجح!' });
        } else {
            res.status(500).json({ status: 'error', message: `⚠️ فشل الاتصال: ${response.status} ${response.statusText}` });
        }
    } catch (error) {
        res.status(500).json({ status: 'error', message: `❌ خطأ في الاتصال: ${error.message}` });
    }
});

async function fetchServices() {
    try {
        const response = await fetch(`${API_URL}/services?key=${API_KEY}`);
        const json = await response.json();

        if (!json || !Array.isArray(json)) {
            console.error("استجابة غير صالحة من smm.africa");
            return [];
        }

        let services = json.filter(s => {
            const name = s.name.toLowerCase();
            for (const black of BLACKLIST) {
                if (name.includes(black)) return false;
            }
            return true;
        });

        services = services.filter(s => s.price >= 0 && s.price <= 50);

        const exchangeRate = await exchangeRateEngine.getRate();

        services = services.map(s => {
            let name = s.name || "خدمة غير معروفة";
            if (name.toLowerCase().includes('followers')) name = name.replace(/followers/gi, 'متابعين');
            if (name.toLowerCase().includes('likes')) name = name.replace(/likes/gi, 'إعجابات');
            if (name.toLowerCase().includes('views')) name = name.replace(/views/gi, 'مشاهدات');
            if (name.toLowerCase().includes('instagram')) name = name.replace(/instagram/gi, 'إنستغرام');
            if (name.toLowerCase().includes('tiktok')) name = name.replace(/tiktok/gi, 'تيك توك');
            if (name.toLowerCase().includes('telegram')) name = name.replace(/telegram/gi, 'تيليجرام');

            let guarantee = 'بدون ضمان';
            let guaranteeLabel = '🔴 بدون ضمان';
            if (name.toLowerCase().includes('30 يوم') || name.toLowerCase().includes('30d')) {
                guarantee = '30 يوم';
                guaranteeLabel = '🟢 ضمان 30 يوم';
            } else if (name.toLowerCase().includes('60 يوم') || name.toLowerCase().includes('60d')) {
                guarantee = '60 يوم';
                guaranteeLabel = '🟡 ضمان 60 يوم';
            } else if (name.toLowerCase().includes('90 يوم') || name.toLowerCase().includes('90d')) {
                guarantee = '90 يوم';
                guaranteeLabel = '🟠 ضمان 90 يوم';
            } else if (name.toLowerCase().includes('365 يوم') || name.toLowerCase().includes('365d') || name.toLowerCase().includes('سنة')) {
                guarantee = '365 يوم';
                guaranteeLabel = '🔵 ضمان 365 يوم';
            } else if (name.toLowerCase().includes('عدم نقصان') || name.toLowerCase().includes('no drop')) {
                guarantee = 'عدم نقصان';
                guaranteeLabel = '⚡ عدم نقصان';
            }

            let isGrowth = false;
            if (name.toLowerCase().includes('زيادة') || name.toLowerCase().includes('grow')) {
                isGrowth = true;
            }

            return {
                ...s,
                name,
                priceUSD: s.price,
                priceIQD: (s.price * exchangeRate).toFixed(0),
                displayPrice: `${s.price}$ (${(s.price * exchangeRate).toFixed(0)} د.ع)`,
                guarantee: guarantee,
                guaranteeLabel: guaranteeLabel,
                isGrowth: isGrowth
            };
        });

        services.sort((a, b) => a.price - b.price);

        return services;
    } catch (error) {
        console.error("خطأ في الاتصال بـ smm.africa:", error.message);
        const exchangeRate = await exchangeRateEngine.getRate();
        return [
            { name: 'متابعين إنستغرام - 1000', price: 5.00, priceUSD: 5.00, priceIQD: (5 * exchangeRate).toFixed(0), displayPrice: `5$ (${(5 * exchangeRate).toFixed(0)} د.ع)`, guarantee: '30 يوم', guaranteeLabel: '🟢 ضمان 30 يوم', isGrowth: false },
            { name: 'مشاهدات تيك توك - 10000', price: 3.50, priceUSD: 3.50, priceIQD: (3.5 * exchangeRate).toFixed(0), displayPrice: `3.50$ (${(3.5 * exchangeRate).toFixed(0)} د.ع)`, guarantee: 'بدون ضمان', guaranteeLabel: '🔴 بدون ضمان', isGrowth: false }
        ];
    }
}

// ===== API Endpoints =====

// 1. تسجيل الدخول
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const data = loadData();
    if (!data.users[username]) {
        data.users[username] = { balance: 0, password: crypto.createHash('sha256').update(password || "1234").digest('hex'), rank: 'برونزي' };
        saveData(data);
    }
    if (data.users[username].password !== crypto.createHash('sha256').update(password).digest('hex')) {
        return res.status(401).json({ error: '❌ كلمة المرور غير صحيحة' });
    }
    res.json({ success: true, balance: data.users[username].balance, rank: data.users[username].rank });
});

// 2. جلب الخدمات مع التصنيفات المتقدمة
app.post('/api/fetch-services', async (req, res) => {
    const { filter } = req.body;
    let services = await fetchServices();

    if (filter === '30d') {
        services = services.filter(s => s.guarantee === '30 يوم');
    } else if (filter === '60d') {
        services = services.filter(s => s.guarantee === '60 يوم');
    } else if (filter === '90d') {
        services = services.filter(s => s.guarantee === '90 يوم');
    } else if (filter === '365d') {
        services = services.filter(s => s.guarantee === '365 يوم');
    } else if (filter === 'no-drop') {
        services = services.filter(s => s.guarantee === 'عدم نقصان');
    } else if (filter === 'growth') {
        services = services.filter(s => s.isGrowth === true);
    } else if (filter === 'no-guarantee') {
        services = services.filter(s => s.guarantee === 'بدون ضمان');
    }

    const categorized = {
        instagram: services.filter(s => s.name.includes('إنستغرام')),
        tiktok: services.filter(s => s.name.includes('تيك توك')),
        telegram: services.filter(s => s.name.includes('تيليجرام')),
        youtube: services.filter(s => s.name.includes('يوتيوب')),
        other: services.filter(s => !s.name.includes('إنستغرام') && !s.name.includes('تيك توك') && !s.name.includes('تيليجرام') && !s.name.includes('يوتيوب'))
    };
    res.json(categorized);
});

// 3. نظام الطلبات
app.post('/api/order', (req, res) => {
    const { username, link, quantity, serviceId } = req.body;
    const data = loadData();
    const user = data.users[username];
    if (!user) return res.status(404).json({ error: 'المستخدم غير موجود' });
    const total = quantity * 0.50;
    if (total > user.balance) return res.status(400).json({ error: '❌ الرصيد غير كافي' });
    user.balance -= total;
    const order = { id: 'ORD-' + Math.floor(Math.random() * 999999), link, quantity, serviceId, price: total, status: 'processing', date: new Date().toISOString() };
    data.orders.push(order);
    saveData(data);
    res.json({ success: true, order, message: '✅ تم تنفيذ الأمر الملكي' });
});

// 4. شحن الرصيد
app.post('/api/auto-payment', (req, res) => {
    const { username, amount } = req.body;
    const data = loadData();
    if (data.users[username]) {
        data.users[username].balance += amount;
        saveData(data);
        res.json({ success: true, message: `✅ تم شحن ${amount}$`, new_balance: data.users[username].balance });
    } else {
        res.status(404).json({ error: 'المستخدم غير موجود' });
    }
});

// 5. الذكاء الاصطناعي
app.post('/api/ai/ask', (req, res) => {
    const { username, question } = req.body;
    const data = loadData();
    if (!data.users[username]) return res.status(404).json({ error: 'المستخدم غير موجود' });
    if (!aiEngine.useQuestion(username)) return res.status(400).json({ error: 'لقد استهلكت أسئلتك المجانية. اشترك الآن.' });
    res.json({ success: true, answer: `إجابة الذكاء الاصطناعي على سؤالك: "${question}"`, remainingQuestions: aiEngine.getRemainingQuestions(username) });
});

app.post('/api/ai/subscribe', (req, res) => {
    const { username, plan } = req.body;
    const data = loadData();
    if (!data.users[username]) return res.status(404).json({ error: 'المستخدم غير موجود' });
    const planDetails = aiEngine.subscriptions[plan];
    if (!planDetails) return res.status(400).json({ error: 'الخطة غير موجودة' });
    if (data.users[username].balance < planDetails.price) return res.status(400).json({ error: 'الرصيد غير كافي' });
    data.users[username].balance -= planDetails.price;
    data.ai.usage[username] = { questions: planDetails.questions, subscription: plan, images: planDetails.images, code: planDetails.code || false };
    saveData(data);
    res.json({ success: true, message: `تم الاشتراك في خطة ${plan} بنجاح.` });
});

// 6. تشغيل السيرفر
app.listen(port, () => {
    console.log(`🏰 إمبراطورية أحمد تعمل على المنفذ ${port}`);
    console.log(`🤖 [AI CEO] يعمل بكامل طاقته.`);
    console.log(`💾 نظام الحفظ التلقائي مفعل.`);
});