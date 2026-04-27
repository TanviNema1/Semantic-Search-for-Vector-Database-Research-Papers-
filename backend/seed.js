require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function ins(label, table, rows) {
  const { error } = await db.from(table).insert(rows);
  if (error) console.warn(` ✗ ${label} – ${error.message}`);
  else console.log(` ✓ ${label} (${rows.length})`);
}

const papers = [
  { title:'Attention Is All You Need', abstract:'We propose the Transformer, a model architecture based solely on attention mechanisms for sequence transduction, dispensing with recurrence and convolutions. Superior results on machine translation benchmarks.', arxiv_id:'1706.03762', published_date:'2017-06-12' },
  { title:'BERT: Pre-training Deep Bidirectional Transformers for NLP', abstract:'We introduce BERT, a language representation model for pre-training deep bidirectional transformers using masked language modelling and next sentence prediction for NLP downstream tasks.', arxiv_id:'1810.04805', published_date:'2018-10-11' },
  { title:'Deep Residual Learning for Image Recognition', abstract:'We present deep residual networks for visual recognition. Residual learning framework eases training of networks substantially deeper than those used previously. CNNs for image classification on ImageNet.', arxiv_id:'1512.03385', published_date:'2015-12-10' },
  { title:'Generative Adversarial Networks', abstract:'We propose a generative adversarial network framework where a generative model G and discriminative model D are trained simultaneously via adversarial process. GAN applications span image synthesis and data augmentation.', arxiv_id:'1406.2661', published_date:'2014-06-10' },
  { title:'GPT-4 Technical Report', abstract:'GPT-4 is a large multimodal language model that can accept image and text inputs and produce text outputs. It exhibits human-level performance on various professional and academic benchmarks using reinforcement learning from human feedback (RLHF).', arxiv_id:'2303.08774', published_date:'2023-03-15' },
  { title:'Large Language Models are Zero-Shot Reasoners', abstract:"We show that the simple prompt 'Let's think step by step' greatly improves zero-shot reasoning in large language models across math, logic and commonsense benchmarks.", arxiv_id:'2205.11916', published_date:'2022-05-24' },
  { title:'Neural Architecture Search via Vectorized Manifold Approximation', abstract:'We present VMAN, a NAS method achieving 40% reduction in GPU hours via vectorized manifold approximation while maintaining state-of-the-art accuracy on ImageNet-1K.', arxiv_id:'2310.04521', published_date:'2023-10-12' },
  { title:'Quantum Error Correction via Topological Surface Codes', abstract:'We present a scalable quantum error correction approach using topological surface codes achieving fault-tolerant computation with significantly reduced qubit overhead.', arxiv_id:'2301.04123', published_date:'2023-01-09' },
  { title:'Cross-Domain Knowledge Transfer via Latent Semantic Analysis', abstract:'We introduce a novel approach using latent vector mapping to bridge semantic gaps across heterogeneous domains for cross-domain transfer learning.', arxiv_id:'2304.11281', published_date:'2023-04-21' },
  { title:'Emergent Behaviors in Distributed Semantic Search Algorithms', abstract:'Distributed search nodes develop highly efficient synchronization patterns when optimizing for semantic overlap across high-dimensional embedding datasets.', arxiv_id:'2305.09123', published_date:'2023-05-03' },
  { title:'CRISPR Gene Editing in Human Embryos: Ethical Boundaries', abstract:'Review of ethical landscape surrounding CRISPR-Cas9 applications in human germline editing, proposing a compliance framework for genomic medicine.', arxiv_id:'2203.07411', published_date:'2022-03-18' },
  { title:'Soft Robotics for Minimally Invasive Surgery', abstract:'Silicone-based actuators in thoracic procedures with novel soft robotic arm design featuring integrated haptic feedback for precision robotic surgery.', arxiv_id:'2207.10923', published_date:'2022-07-22' },
  { title:'Reinforcement Learning from Human Feedback for Alignment', abstract:'We study RLHF methods for aligning large language models with human preferences. Fine-tuning GPT models using reward models trained on human comparisons reduces harmful outputs.', arxiv_id:'2203.02155', published_date:'2022-03-04' },
  { title:'Diffusion Models Beat GANs on Image Synthesis', abstract:'Denoising diffusion probabilistic models achieve better image quality than GANs. We improve classifier guidance for conditional image generation with diffusion.', arxiv_id:'2105.05233', published_date:'2021-05-11' },
  { title:'LoRA: Low-Rank Adaptation of Large Language Models', abstract:'LoRA reduces trainable parameters for LLM fine-tuning by injecting low-rank matrices into transformer layers, achieving performance comparable to full fine-tuning at a fraction of the cost.', arxiv_id:'2106.09685', published_date:'2021-06-17' },
  { title:'Retrieval-Augmented Generation for Knowledge-Intensive NLP', abstract:'RAG combines parametric and non-parametric memory for language generation. A retriever fetches relevant documents from a dense vector index, improving factual accuracy in LLM outputs.', arxiv_id:'2005.11401', published_date:'2020-05-22' },
  { title:'LangChain: Building Applications with Large Language Models', abstract:'LangChain provides a framework for composing LLM-powered pipelines including retrieval, agents, memory and tool use for building AI applications and autonomous agents.', arxiv_id:'2302.07842', published_date:'2023-02-15' },
  { title:'Vector Databases for Semantic Search at Scale', abstract:'We evaluate vector database architectures including FAISS, Pinecone, and pgvector for approximate nearest neighbour search over billion-scale embedding spaces in production AI systems.', arxiv_id:'2309.11355', published_date:'2023-09-20' },
  { title:'Graph Neural Networks for Molecular Property Prediction', abstract:'GNNs learn molecular representations directly from graph structure for drug discovery. Our model predicts bioactivity, toxicity, and solubility across benchmark molecular datasets.', arxiv_id:'1806.02473', published_date:'2018-06-07' },
  { title:'Self-Supervised Learning for Visual Representations', abstract:'SimCLR and MoCo demonstrate that contrastive self-supervised learning on unlabelled images produces visual representations competitive with supervised ImageNet pre-training.', arxiv_id:'2002.05709', published_date:'2020-02-13' },
  { title:'Federated Learning: Collaborative Machine Learning without Data Sharing', abstract:'Federated learning enables model training across decentralised devices without sharing raw data, preserving privacy while aggregating gradients from edge nodes.', arxiv_id:'1602.05629', published_date:'2016-02-17' },
  { title:'Knowledge Graphs for AI-Powered Recommendation Systems', abstract:'We integrate knowledge graph embeddings into collaborative filtering for recommendation, capturing semantic entity relationships that improve diversity and cold-start performance.', arxiv_id:'1905.07854', published_date:'2019-05-19' },
  { title:'Prompt Engineering for Large Language Models: A Survey', abstract:'We survey prompt engineering techniques including zero-shot, few-shot, chain-of-thought, self-consistency, and tool-augmented prompting for steering LLM behaviour.', arxiv_id:'2302.11382', published_date:'2023-02-22' },
  { title:'Multimodal Learning with Vision-Language Models', abstract:'CLIP and ALIGN train vision-language models on image-text pairs using contrastive objectives, enabling zero-shot image classification and cross-modal semantic retrieval.', arxiv_id:'2103.00020', published_date:'2021-02-26' },
  { title:'Deep Learning for Time Series Anomaly Detection', abstract:'We apply LSTM autoencoders and transformer models to detect anomalies in multivariate time series for predictive maintenance and IoT sensor monitoring applications.', arxiv_id:'2009.06800', published_date:'2020-09-14' },
  { title:'Explainability in Deep Neural Networks: SHAP and LIME', abstract:'We review model-agnostic explainability methods including SHAP values and LIME for interpreting deep learning predictions in healthcare, finance and autonomous driving.', arxiv_id:'1705.07874', published_date:'2017-05-22' },
  { title:'Object Detection with YOLO: Real-Time Neural Networks', abstract:'YOLO frames object detection as a regression problem on bounding boxes and class probabilities, enabling real-time detection in computer vision applications.', arxiv_id:'1506.02640', published_date:'2015-06-08' },
  { title:'Semantic Segmentation with Fully Convolutional Networks', abstract:'FCNs adapt CNNs for pixel-wise semantic segmentation. We show that fully convolutional networks with skip connections achieve state-of-the-art on PASCAL VOC.', arxiv_id:'1411.4038', published_date:'2014-11-14' },
  { title:'Neural Machine Translation with Sequence-to-Sequence Learning', abstract:'Sequence-to-sequence learning with LSTM encoder-decoder architectures for neural machine translation. Attention mechanism aligns source and target tokens.', arxiv_id:'1409.3215', published_date:'2014-09-10' },
  { title:'Speech Recognition with Deep Recurrent Neural Networks', abstract:'Deep RNNs with connectionist temporal classification achieve state-of-the-art on speech recognition benchmarks without hand-engineered phoneme features.', arxiv_id:'1303.5778', published_date:'2013-03-22' },
  { title:'Word2Vec: Distributed Representations of Words', abstract:'We present efficient methods for learning high-quality distributed vector representations from large unstructured text corpora. Word embeddings capture semantic and syntactic regularities.', arxiv_id:'1301.3781', published_date:'2013-01-16' },
  { title:'Dropout: A Simple Way to Prevent Neural Networks from Overfitting', abstract:'Dropout randomly drops units during training to prevent co-adaptation in deep neural networks, providing a powerful regularisation technique for deep learning.', arxiv_id:'1207.0580', published_date:'2012-07-03' },
  { title:'Adam: A Method for Stochastic Optimization', abstract:'Adam is an algorithm for first-order gradient-based optimization using adaptive estimates of lower-order moments. Widely used optimizer for deep learning and neural network training.', arxiv_id:'1412.6980', published_date:'2014-12-22' },
  { title:'Batch Normalization for Deep Neural Networks', abstract:'Batch normalization accelerates training of deep networks by normalising layer inputs, reducing internal covariate shift and allowing higher learning rates in neural network optimization.', arxiv_id:'1502.03167', published_date:'2015-02-11' },
  { title:'AlphaFold: Protein Structure Prediction Using AI', abstract:'AlphaFold uses deep learning and attention mechanisms to predict 3D protein structures from amino acid sequences with near-experimental accuracy, revolutionising computational biology.', arxiv_id:'2021.07318', published_date:'2021-07-15' },
  { title:'Autonomous Driving with Deep Reinforcement Learning', abstract:'Deep RL agents learn end-to-end autonomous driving policies from raw sensor data. We combine model-based planning with learned neural policies for highway navigation.', arxiv_id:'2006.04779', published_date:'2020-06-08' },
  { title:'Natural Language Understanding with Pre-trained Language Models', abstract:'Pre-trained language models fine-tuned on downstream NLU tasks achieve state-of-the-art across GLUE benchmarks including sentiment, entailment and question answering.', arxiv_id:'1901.08149', published_date:'2019-01-23' },
  { title:'Stable Diffusion: High-Resolution Image Synthesis', abstract:'Latent diffusion models perform image synthesis in compressed latent space enabling high-resolution text-to-image generation efficiently using denoising diffusion models.', arxiv_id:'2112.10752', published_date:'2021-12-20' },
  { title:'Sparse Transformers for Long-Sequence Modelling', abstract:'Sparse attention patterns in transformers reduce complexity from quadratic to linear in sequence length, enabling modelling of long documents, audio and genomic sequences.', arxiv_id:'1904.10509', published_date:'2019-04-23' },
  { title:'Meta-Learning: Learning to Learn with Few Examples', abstract:'MAML and Prototypical Networks learn to rapidly adapt to new tasks from few examples, enabling few-shot classification and regression across diverse machine learning domains.', arxiv_id:'1703.03400', published_date:'2017-03-09' },
  { title:'Contrastive Learning for Sentence Embeddings', abstract:'SimCSE uses contrastive learning to produce high-quality sentence embeddings for semantic textual similarity, information retrieval and NLP semantic search applications.', arxiv_id:'2104.08821', published_date:'2021-04-18' },
  { title:'Knowledge Distillation for Efficient Neural Networks', abstract:'Teacher-student knowledge distillation compresses large neural networks into smaller models maintaining accuracy while reducing inference latency for edge AI deployment.', arxiv_id:'1503.02531', published_date:'2015-03-09' },
  { title:'Quantum Machine Learning: A Survey', abstract:'We survey quantum algorithms for machine learning including quantum SVMs, quantum neural networks, and variational quantum circuits for speedup on learning tasks.', arxiv_id:'2003.14109', published_date:'2020-03-31' },
  { title:'Neural Information Retrieval with Dense Passage Retrieval', abstract:'DPR uses dual-encoder BERT models to learn dense vector representations for open-domain question answering retrieval, outperforming sparse BM25 in semantic search tasks.', arxiv_id:'2004.04906', published_date:'2020-04-09' },
  { title:'Ethics and Fairness in Algorithmic Machine Learning Systems', abstract:'We analyse algorithmic bias, fairness metrics, and ethical frameworks for responsible AI deployment in criminal justice, hiring, and healthcare decision-making systems.', arxiv_id:'1908.09635', published_date:'2019-08-26' },
  { title:'Transformer XL: Attentive Language Models Beyond Fixed Length', abstract:'Transformer-XL introduces segment-level recurrence and relative positional encoding to capture long-range dependencies in language models beyond fixed context windows.', arxiv_id:'1901.02860', published_date:'2019-01-09' },
  { title:'CLIP: Connecting Text and Images for Zero-Shot Vision', abstract:'CLIP trains visual models on 400M image-text pairs using contrastive loss, enabling zero-shot transfer to downstream computer vision tasks without task-specific training data.', arxiv_id:'2103.00020v2', published_date:'2021-03-01' },
  { title:'Mixture of Experts for Scalable Language Models', abstract:'Sparse mixture of experts layers route tokens to subsets of parameters enabling efficient scaling of language models to trillion parameters with constant computational cost per token.', arxiv_id:'2101.03961', published_date:'2021-01-11' },
  { title:'Neural Ordinary Differential Equations', abstract:'Neural ODEs parameterise the derivative of hidden states using neural networks. Continuous-depth networks evaluated by ODE solvers with adaptive computation.', arxiv_id:'1806.07366', published_date:'2018-06-19' },
  { title:'Protein Language Models for Sequence Understanding', abstract:'ESM and ProtTrans apply transformer language models to protein sequences, learning evolutionary information and enabling zero-shot prediction of protein function and structure.', arxiv_id:'2110.13289', published_date:'2021-10-25' },
];

const allCats = [
  { name:'Machine Learning',            arxiv_code:'cs.LG'    },
  { name:'Natural Language Processing', arxiv_code:'cs.CL'    },
  { name:'Computer Vision',             arxiv_code:'cs.CV'    },
  { name:'Robotics',                    arxiv_code:'cs.RO'    },
  { name:'Quantum Computing',           arxiv_code:'quant-ph' },
  { name:'Bioinformatics',              arxiv_code:'q-bio.GN' },
];

// category mapping per paper (by arxiv_id → [arxiv_codes])
const paperCats = {
  '1706.03762':['cs.LG','cs.CL'], '1810.04805':['cs.CL','cs.LG'], '1512.03385':['cs.CV','cs.LG'],
  '1406.2661':['cs.LG','cs.CV'], '2303.08774':['cs.CL','cs.LG'], '2205.11916':['cs.CL','cs.LG'],
  '2310.04521':['cs.LG','cs.CV'], '2301.04123':['quant-ph'], '2304.11281':['cs.LG','cs.CL'],
  '2305.09123':['cs.LG'], '2203.07411':['q-bio.GN'], '2207.10923':['cs.RO'],
  '2203.02155':['cs.CL','cs.LG'], '2105.05233':['cs.CV','cs.LG'], '2106.09685':['cs.CL','cs.LG'],
  '2005.11401':['cs.CL','cs.LG'], '2302.07842':['cs.CL','cs.LG'], '2309.11355':['cs.LG'],
  '1806.02473':['cs.LG','q-bio.GN'], '2002.05709':['cs.CV','cs.LG'], '1602.05629':['cs.LG'],
  '1905.07854':['cs.LG'], '2302.11382':['cs.CL','cs.LG'], '2103.00020':['cs.CV','cs.CL'],
  '2009.06800':['cs.LG'], '1705.07874':['cs.LG'], '1506.02640':['cs.CV','cs.LG'],
  '1411.4038':['cs.CV','cs.LG'], '1409.3215':['cs.CL','cs.LG'], '1303.5778':['cs.CL','cs.LG'],
  '1301.3781':['cs.CL','cs.LG'], '1207.0580':['cs.LG'], '1412.6980':['cs.LG'],
  '1502.03167':['cs.LG'], '2021.07318':['q-bio.GN','cs.LG'], '2006.04779':['cs.RO','cs.LG'],
  '1901.08149':['cs.CL','cs.LG'], '2112.10752':['cs.CV','cs.LG'], '1904.10509':['cs.CL','cs.LG'],
  '1703.03400':['cs.LG'], '2104.08821':['cs.CL','cs.LG'], '1503.02531':['cs.LG'],
  '2003.14109':['quant-ph','cs.LG'], '2004.04906':['cs.CL','cs.LG'], '1908.09635':['cs.LG'],
  '1901.02860':['cs.CL','cs.LG'], '2103.00020v2':['cs.CV','cs.CL'], '2101.03961':['cs.LG','cs.CL'],
  '1806.07366':['cs.LG'], '2110.13289':['q-bio.GN','cs.LG'],
};

async function seed() {
  console.log('\n── Extended Seed ─────────────────────────────────────────────\n');

  // 1. venue
  await ins('venue', 'venue', [
    { name:'NeurIPS 2017', publisher:'NeurIPS Foundation', impact_factor:19.23 },
    { name:'ICML 2023',   publisher:'PMLR',               impact_factor:18.11 },
    { name:'SIGIR 2023',  publisher:'ACM',                impact_factor:12.40 },
    { name:'Nature Biotech 2022', publisher:'Springer Nature', impact_factor:46.90 },
    { name:'Science Robotics 2022', publisher:'AAAS',     impact_factor:25.00 },
    { name:'arXiv Preprint', publisher:'Cornell University', impact_factor:0 },
    { name:'ICLR 2023',  publisher:'OpenReview',          impact_factor:16.20 },
    { name:'ACL 2023',   publisher:'ACL Anthology',       impact_factor:14.50 },
  ]);

  // 2. categories
  await ins('categories', 'categories', allCats);

  // 3. papers
  await ins('papers', 'papers', papers);

  // 4. Fetch IDs
  const { data: pRows } = await db.from('papers').select('paper_id,arxiv_id').order('paper_id');
  const { data: cRows } = await db.from('categories').select('category_id,arxiv_code').order('category_id');
  const pid = (arxiv) => pRows.find(p => p.arxiv_id === arxiv)?.paper_id;
  const cid = (code)  => cRows.find(c => c.arxiv_code === code)?.category_id;
  console.log(' ✓ fetched IDs');

  // 5. paper_categories
  const pcRows = [];
  for (const [arxiv, codes] of Object.entries(paperCats)) {
    const pId = pid(arxiv);
    if (!pId) continue;
    for (const code of codes) {
      const cId = cid(code);
      if (cId) pcRows.push({ paper_id: pId, category_id: cId });
    }
  }
  await ins('paper_categories', 'paper_categories', pcRows);

  // 6. citations (seed a few key ones)
  const citeLinks = [
    ['1810.04805','1706.03762'], ['2205.11916','1706.03762'], ['2303.08774','1706.03762'],
    ['2106.09685','1706.03762'], ['2302.11382','1810.04805'], ['2005.11401','1810.04805'],
    ['2104.08821','1810.04805'], ['1901.02860','1706.03762'], ['2302.07842','2005.11401'],
    ['2309.11355','2104.08821'], ['2310.04521','1706.03762'], ['2304.11281','1706.03762'],
    ['2305.09123','2304.11281'], ['2304.11281','1810.04805'], ['2004.04906','1810.04805'],
    ['2203.02155','1706.03762'], ['2105.05233','1406.2661'],  ['2112.10752','2105.05233'],
    ['2103.00020','1706.03762'], ['2103.00020v2','2103.00020'],['2303.08774','2203.02155'],
    ['1806.02473','1512.03385'], ['2021.07318','1806.02473'], ['2110.13289','2021.07318'],
  ];
  const citRows = citeLinks
    .map(([a,b]) => ({ citing_paper_id: pid(a), cited_paper_id: pid(b), citation_context: 'Builds upon' }))
    .filter(r => r.citing_paper_id && r.cited_paper_id);
  await ins('citations', 'citations', citRows);

  // 7. app_users
  await ins('app_users', 'app_users', [{ name:'Dr. Aris Thorne', email:'athorne@semai.org' }]);

  // 8. embedding_models
  await ins('embedding_models', 'embedding_models', [
    { model_name:'Vector-Core-3.0', dimensions:1536, is_active:true,  deployed_at:'2023-09-01' },
    { model_name:'Legacy-Lite-2.4', dimensions:768,  is_active:false, deployed_at:'2022-03-15' },
    { model_name:'Experimental-X1', dimensions:2048, is_active:false, deployed_at:'2024-01-10' },
  ]);

  // 9. embeddings_drift
  const base = new Date('2024-01-01');
  const driftScores = [0.95,0.94,0.93,0.95,0.96,0.94,0.92,0.91,0.93,0.94,0.92,0.90,0.89,0.91,0.88,0.87,0.89,0.90];
  const { data: mRow } = await db.from('embedding_models').select('model_id').eq('is_active',true).single();
  await ins('embeddings_drift', 'embeddings_drift',
    driftScores.map((s,i) => { const d=new Date(base); d.setDate(d.getDate()+i*7); return { model_id:mRow?.model_id, drift_score:s, measured_at:d.toISOString() }; })
  );

  // 10. search_history
  const { data: uRow } = await db.from('app_users').select('user_id').single();
  const userId = uRow?.user_id;
  await ins('search_history', 'search_history', [
    { query_text:'machine learning neural networks', user_id:userId, results_count:22 },
    { query_text:'transformer attention nlp',        user_id:userId, results_count:15 },
    { query_text:'image recognition deep learning',  user_id:userId, results_count:11 },
    { query_text:'quantum computing algorithms',     user_id:userId, results_count:4  },
    { query_text:'protein structure prediction',     user_id:userId, results_count:3  },
  ]);

  // 11. user_saved_papers
  const saved = ['1706.03762','1810.04805','2303.08774','2106.09685'];
  const saveRows = saved.map(arxiv => ({ user_id:userId, paper_id:pid(arxiv), saved_at:new Date().toISOString() })).filter(r=>r.paper_id);
  await ins('user_saved_papers', 'user_saved_papers', saveRows);

  console.log('\n── Seeding complete ✅ ──────────────────────────────────────\n');
  process.exit(0);
}

seed().catch(e => { console.error(e); process.exit(1); });
