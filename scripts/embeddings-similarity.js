import { client } from "../lib/openai.js";

// 定義測試文字
const texts = [
  "我喜歡貓",
  "貓咪很可愛",
  "我養了一隻貓",
  "今天天氣很好",
  "我要去買菜",
  "電腦壞了",
  "就在剛剛下起了大雨",
  "春天的天氣就像後母心一樣，說變就變",
  "時值仲夏，烈日炎炎，熱得人們汗流浹背",
  "應付帳款一萬元整",
    "應，收帳款一萬元整",
    "應付帳款，一萬元整",
];

/**
 * 計算余弦相似度
 * @param {number[]} a - 向量 a
 * @param {number[]} b - 向量 b
 * @returns {number} 余弦相似度分數
 */
function cosineSimilarity(a, b) {
  const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
  const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
  const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
  
  if (magnitudeA === 0 || magnitudeB === 0) return 0;
  return dotProduct / (magnitudeA * magnitudeB);
}

/**
 * 主函數：計算文字相似度
 */
async function main() {
  try {
    console.log("🚀 開始取得文本向量...\n");
    console.log("測試文本：");
    texts.forEach((text, i) => {
      console.log(`  ${i + 1}. ${text}`);
    });
    console.log();

    // 呼叫 Embeddings API 取得向量
    const response = await client.embeddings.create({
      model: "text-embedding-3-small",
      input: texts,
    });

    const embeddings = response.data.map(item => item.embedding);
    
    console.log(`✅ 成功取得 ${embeddings.length} 個向量\n`);

    // 按每三個句子分組分析
    console.log("\n" + "═".repeat(70));
    console.log("🔍 按組分析（每三個句子為一組）");
    console.log("═".repeat(70) + "\n");

    const groupSize = 3;
    const numGroups = Math.ceil(texts.length / groupSize);

    for (let groupIdx = 0; groupIdx < numGroups; groupIdx++) {
      const startIdx = groupIdx * groupSize;
      const endIdx = Math.min(startIdx + groupSize, texts.length);
      const groupTexts = texts.slice(startIdx, endIdx);
      const groupIndices = Array.from({ length: endIdx - startIdx }, (_, i) => startIdx + i);

      console.log(`\n📋 第 ${groupIdx + 1} 組（文本 ${groupIndices.map(i => i + 1).join(", ")}）：`);
      console.log("─".repeat(70));

      // 顯示該組的文本
      groupTexts.forEach((text, i) => {
        console.log(`  ${groupIndices[i] + 1}. ${text}`);
      });

      // 顯示組內相似度矩陣
      console.log("\n  📊 組內相似度矩陣：");
      console.log("  " + "".padEnd(12), groupIndices.map((i) => `文${i + 1}`.padEnd(8)).join(""));
      console.log("  " + "─".repeat(12 + groupIndices.length * 8));

      for (let i = 0; i < groupIndices.length; i++) {
        let row = `  文本${groupIndices[i] + 1}`.padEnd(14);
        for (let j = 0; j < groupIndices.length; j++) {
          const similarity = cosineSimilarity(embeddings[groupIndices[i]], embeddings[groupIndices[j]]);
          row += similarity.toFixed(3).padEnd(8);
        }
        console.log(row);
      }

      // 計算組內相似度
      const groupSimilarities = [];
      for (let i = 0; i < groupIndices.length; i++) {
        for (let j = i + 1; j < groupIndices.length; j++) {
          const idx1 = groupIndices[i];
          const idx2 = groupIndices[j];
          const similarity = cosineSimilarity(embeddings[idx1], embeddings[idx2]);
          groupSimilarities.push({
            text1: texts[idx1],
            text2: texts[idx2],
            similarity: similarity,
            index1: idx1 + 1,
            index2: idx2 + 1
          });
        }
      }

      // 排序並顯示組內相似度排名
      groupSimilarities.sort((a, b) => b.similarity - a.similarity);

      if (groupSimilarities.length > 0) {
        console.log("\n  🏆 組內相似度排名：");
        groupSimilarities.forEach((item, idx) => {
          const bar = "█".repeat(Math.round(item.similarity * 20));
          const emptyBar = "░".repeat(20 - Math.round(item.similarity * 20));
          console.log(
            `    ${idx + 1}. 文本${item.index1} ↔ 文本${item.index2}: ${item.similarity.toFixed(4)} [${bar}${emptyBar}]`
          );
          console.log(`       "${item.text1}" ↔ "${item.text2}"`);
        });

        // 計算組內平均相似度
        const avgSimilarity = groupSimilarities.reduce((sum, item) => sum + item.similarity, 0) / groupSimilarities.length;
        console.log(`\n  📈 組內平均相似度: ${avgSimilarity.toFixed(4)}`);

        // 判定組別主題
        if (avgSimilarity > 0.6) {
          console.log(`  ✅ 判定: 【高度相關】該組句子主題一致，語義相近`);
        } else if (avgSimilarity > 0.4) {
          console.log(`  ⚠️  判定: 【部分相關】該組句子有一定關聯，但主題不夠統一`);
        } else {
          console.log(`  ❌ 判定: 【低度相關】該組句子主題各異，語義距離遠`);
        }
      }
    }

  } catch (error) {
    console.error("❌ 錯誤:", error.message);
    process.exit(1);
  }
}

main();
