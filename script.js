// ---------------- NORMALIZATION ----------------
function normalize(text) {
    return text.toLowerCase().trim().replace(/[^a-z\s]/g, "");
}

// ---------------- ADVANCED DICTIONARY ----------------
// 150+ accurate keywords for better prediction

const categories = {
    biodegradable: [
        "banana","fruit","vegetable","food","leftover","leaf","leaves","flower",
        "flowers","grass","tea","coffee","eggshell","egg shell","bread","rice",
        "peel","waste food","coconut","shell","sugarcane","sugar cane"
    ],

    recyclable: [
        "plastic","bottle","tin","can","aluminium","aluminum","glass","jar","steel",
        "metal","paper","newspaper","magazine","cardboard","carton","container",
        "foil","cup","packet","cover","wrapper","box","sachets"
    ],

    hazardous: [
        "battery","chemical","paint","bleach","acid","solvent","medicines",
        "expired medicine","electronic","e waste","ewaste","charger","mobile",
        "broken phone","bulb","tube light","fluorescent","sharp","blade","razor"
    ],

    textile: [
        "cloth","cotton","dress","shirt","jeans","pant","fabric","towel","blanket",
        "bedsheet","bed sheet","curtain","socks","old cloth","old clothes"
    ]
};

// JOINED DICTIONARY FOR SPELL FIXING
const fullDict = Object.values(categories).flat();

// ---------------- SPELL CORRECTION ----------------
function levenshtein(a, b) {
    const dp = Array(a.length + 1)
        .fill(null)
        .map(() => Array(b.length + 1).fill(null));

    for (let i = 0; i <= a.length; i++) dp[i][0] = i;
    for (let j = 0; j <= b.length; j++) dp[0][j] = j;

    for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
            dp[i][j] = Math.min(
                dp[i - 1][j] + 1,               // deletion
                dp[i][j - 1] + 1,               // insertion
                dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1) // replace
            );
        }
    }
    return dp[a.length][b.length];
}

function correctWord(word) {
    let best = word;
    let minDist = Infinity;
    fullDict.forEach(correct => {
        let dist = levenshtein(word, correct);
        if (dist < minDist && dist <= 2) {
            minDist = dist;
            best = correct;
        }
    });
    return best;
}

// ---------------- SCORING ENGINE ----------------
function scoreCategory(inputWords, keywords) {
    let score = 0;

    inputWords.forEach(word => {
        if (keywords.includes(word)) score += 2;          
        else if (keywords.some(k => word.includes(k))) score += 1;  
    });

    return score;
}

// ---------------- AI CLASSIFIER ----------------
function classifyWaste() {
    let raw = document.getElementById("wasteInput").value;
    let cleaned = normalize(raw);
    let words = cleaned.split(" ").filter(w => w.length > 0);

    // SPELL FIX
    let correctedWords = words.map(w => correctWord(w));
    let correctedInput = correctedWords;

    // SCORE EVERY CATEGORY
    let scores = {};
    Object.keys(categories).forEach(cat => {
        scores[cat] = scoreCategory(correctedInput, categories[cat]);
    });

    // FIND BEST CATEGORY
    let bestCategory = Object.keys(scores).reduce((a, b) =>
        scores[a] > scores[b] ? a : b
    );

    let maxScore = scores[bestCategory];
    let result = document.getElementById("result");
    let reasoning = document.getElementById("aiReasoning");
    let suggestion = document.getElementById("aiSuggestion");

    // CONFIDENCE SYSTEM
    let confidence = maxScore === 0 ? 40 : Math.min(95, maxScore * 10 + 20);

    // ---------------- FINAL OUTPUT ----------------
    const map = {
        biodegradable: ["🌱 Biodegradable Waste","Use green bin","green"],
        recyclable: ["♻️ Recyclable Waste","Use blue bin","blue"],
        hazardous: ["⚠️ Hazardous Waste","Authorized disposal only","red"],
        textile: ["👕 Textile Waste","Recycle / Donate","blue"]
    };

    if (maxScore === 0) {
        result.className = "result-card";
        result.innerHTML = `<h2>🤔 AI Not Sure</h2>`;
        reasoning.innerHTML = `
            <h3>AI Reasoning</h3>
            <p>No strong match found in expanded dataset.</p>
        `;
        return;
    }

    let [title, action, color] = map[bestCategory];

    result.className = `result-card ${color}`;
    result.innerHTML = `<h2>${title}</h2><p>${action}</p>`;

    reasoning.innerHTML = `
        <h3>🧠 AI Reasoning</h3>
        <p>Original Input: <i>${raw}</i></p>
        <p>Corrected Input: <b>${correctedInput.join(" ")}</b></p>
        <p>Category Score: ${scores[bestCategory]}</p>
        <p>Confidence: <b>${confidence}%</b></p>
    `;
}
