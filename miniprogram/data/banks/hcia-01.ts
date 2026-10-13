// BANK-META {"id":"hcia-01","name":"HCIA 一号题库"}
// 由 tools/bank.mjs install 生成，请勿手改。
import type { Bank } from '../../core/schema';

const bank: Bank = {
  "schemaVersion": "1.0",
  "bank": {
    "id": "hcia-01",
    "name": "HCIA 一号题库",
    "subject": "HCIA-AI",
    "version": "1.0.0",
    "description": "由「HCIA一号题库1-100.txt」转换而来，解析与标签待 AI 补全",
    "sourceFile": "HCIA一号题库1-100.txt",
    "questionCount": 100,
    "convertedAt": "2026-10-11T14:25:40.439Z",
    "analysisGeneratedAt": "2026-10-11T14:27:59.288Z",
    "analysisCoverage": "100/100"
  },
  "questions": [
    {
      "id": "q0086f169ba",
      "no": 1,
      "type": "multiple",
      "stem": "在深度学习任务中，遇到数据不平衡的问题时，可以用以下哪些方法进行解决？",
      "options": [
        {
          "key": "A",
          "text": "过采样"
        },
        {
          "key": "B",
          "text": "随机采样"
        },
        {
          "key": "C",
          "text": "随机欠采样"
        },
        {
          "key": "D",
          "text": "重编码"
        }
      ],
      "answer": [
        "A",
        "C"
      ],
      "analysis": "过采样通过复制或合成少数类样本提升其占比，随机欠采样则丢弃部分多数类样本使两类趋于均衡，二者都直接改变样本类别分布，是处理数据不平衡的主流做法。随机采样只是从整体数据中抽取子集，没有针对类别失衡做方向性调整，无法缓解偏斜；重编码改变的是标签的数值表示形式而非样本数量，对不平衡问题没有帮助。",
      "tags": [
        "过采样",
        "随机欠采样",
        "数据不平衡"
      ],
      "chapter": "数据工程与数据处理",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qfa239f4dee",
      "no": 2,
      "type": "judge",
      "stem": "PyTorch、MindSpore等AI开发框架通常提供内置的数据处理功能，用于数据采集、数据清洗、特征选择和归一化等操作。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "T"
      ],
      "analysis": "PyTorch 的 torch.utils.data、torchvision 与 MindSpore 的 mindspore.dataset 都内置了数据集加载、清洗过滤、特征变换与归一化等算子，可把原始数据直接组织成训练所需的流水线，因此该说法成立。需要注意的是框架提供的是可编程的数据处理能力，具体清洗规则与业务特征仍要由开发者按场景配置，并非全自动完成。",
      "tags": [
        "MindSpore",
        "PyTorch",
        "数据预处理"
      ],
      "chapter": "AI 开发框架",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qff67193b1f",
      "no": 3,
      "type": "single",
      "stem": "在智慧医疗场景下，以下技术未加速 AI 模型建设的是哪一项？",
      "options": [
        {
          "key": "A",
          "text": "临床知识图谱 – 数据挖掘"
        },
        {
          "key": "B",
          "text": "虚拟环境 – 算法实训"
        },
        {
          "key": "C",
          "text": "智能终端 – 边缘训练"
        },
        {
          "key": "D",
          "text": "医学影像–计算机视觉"
        }
      ],
      "answer": [
        "C"
      ],
      "analysis": "智能终端侧算力与功耗受限，通常只做边缘推理，模型训练仍依赖云端或数据中心的算力集群，所以“边缘训练”并不能加速模型建设。临床知识图谱可挖掘结构化医学知识辅助特征构建，虚拟仿真环境能以低成本训练和验证算法，医学影像结合计算机视觉是成熟落地方向，三者都实实在在推动了模型研发。",
      "tags": [
        "知识图谱",
        "医学影像",
        "边缘推理"
      ],
      "chapter": "AI 应用与行业场景",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qa96bc649a9",
      "no": 4,
      "type": "single",
      "stem": "在深度学习网络中，反向传播算法用于计算各层参数的梯度，在反向传播算法中使用什么法则进行链式求导？",
      "options": [
        {
          "key": "A",
          "text": "乘法法则"
        },
        {
          "key": "B",
          "text": "链式法则"
        },
        {
          "key": "C",
          "text": "对等法则"
        },
        {
          "key": "D",
          "text": "归一法则"
        }
      ],
      "answer": [
        "B"
      ],
      "analysis": "反向传播依据链式法则，把损失函数对各层参数的偏导逐层相乘传递，从输出层一直回传到输入层，从而高效求出每层权重的梯度。乘法法则只描述乘积形式函数的求导，对等法则和归一法则并非数学求导规则，都用来说明复合函数的逐层求导过程。",
      "tags": [
        "反向传播",
        "链式法则",
        "梯度"
      ],
      "chapter": "深度学习与神经网络",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qee6ab600e3",
      "no": 5,
      "type": "single",
      "stem": "a = [0,1,2,3,4,5,6,7,8,9]; a = Tensor (a, dtype=float32); 在 MindSpore 中，执行以上这段代码后，以下描述正确的是哪个选项？",
      "options": [
        {
          "key": "A",
          "text": "创建一个维度为 (1,10) 的 Tensor"
        },
        {
          "key": "B",
          "text": "执行错误，无法创建 Tensor"
        },
        {
          "key": "C",
          "text": "创建一个维度为 (10,10) 的 Tensor"
        },
        {
          "key": "D",
          "text": "执行错误，a 必须是 numpy 数组，不能是列表"
        }
      ],
      "answer": [
        "C"
      ],
      "analysis": "MindSpore 的 Tensor 既接受 numpy 数组也直接接受 Python 列表，会把列表元素按指定类型转成 float32 张量；本题列表含 10 个标量且无嵌套，结果应是形状 (10,) 的一维张量，故 B、D 的说法不成立。只有传入 10 行 10 列的嵌套列表，才会得到 (10,10) 的形状。",
      "tags": [
        "MindSpore",
        "Tensor",
        "张量形状"
      ],
      "chapter": "AI 开发框架",
      "difficulty": 3,
      "source": "HCIA一号题库1-100",
      "reviewNote": "列表含10个元素，Tensor形状应为(10,)，选项无此答案"
    },
    {
      "id": "q448eac2dd0",
      "no": 6,
      "type": "single",
      "stem": "在 AI 模型开发时，以下哪种操作不属于模型定义的步骤？",
      "options": [
        {
          "key": "A",
          "text": "选择损失函数"
        },
        {
          "key": "B",
          "text": "确定输入输出"
        },
        {
          "key": "C",
          "text": "数据清洗"
        },
        {
          "key": "D",
          "text": "搭建神经网络"
        }
      ],
      "answer": [
        "C"
      ],
      "analysis": "模型定义阶段只负责确定输入输出规格、搭建神经网络结构并选定损失函数与优化器，使网络形成可训练的计算图。数据清洗属于数据预处理环节，要在数据送入模型之前完成，用于剔除缺失值、异常值和重复样本，它改变的是数据质量而不是网络结构，因此不属于模型定义的步骤。",
      "tags": [
        "损失函数",
        "网络结构",
        "数据清洗"
      ],
      "chapter": "AI 开发框架",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q762e6f44cf",
      "no": 7,
      "type": "single",
      "stem": "智能驾驶的能力越来越强，以下哪一项因素不是支撑它的关键因素？",
      "options": [
        {
          "key": "A",
          "text": "强大的 AI 算法"
        },
        {
          "key": "B",
          "text": "高性能的车规芯片"
        },
        {
          "key": "C",
          "text": "优质的传统交通"
        },
        {
          "key": "D",
          "text": "精准的地图与定位"
        }
      ],
      "answer": [
        "C"
      ],
      "analysis": "智能驾驶的能力来自感知与决策算法、车规级高算力芯片、高精地图与精准定位三方面配合，它们共同决定车辆能不能看懂、算得动、定得准。传统交通基础设施属于既有道路环境，是自动驾驶系统需要适应和理解的对象，而不是提升智能驾驶水平的技术因素。",
      "tags": [
        "智能驾驶",
        "车规芯片",
        "高精定位"
      ],
      "chapter": "AI 应用与行业场景",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qb20c07731c",
      "no": 8,
      "type": "multiple",
      "stem": "LSTM 网络结构中由哪些模块共同决定了当前细胞状态需要保留的信息？",
      "options": [
        {
          "key": "A",
          "text": "上一层的隐藏状态"
        },
        {
          "key": "B",
          "text": "当前的输入信息"
        },
        {
          "key": "C",
          "text": "当前层的隐藏状态"
        },
        {
          "key": "D",
          "text": "上一层的细胞状态"
        }
      ],
      "answer": [
        "A",
        "B",
        "D"
      ],
      "analysis": "LSTM 的遗忘门和输入门都以当前输入 x_t 与上一层隐藏状态 h_{t-1} 为输入，分别决定丢弃多少旧信息、写入多少新信息，再与上一层细胞状态 C_{t-1} 相加得到当前细胞状态。当前层的隐藏状态 h_t 是更新后的细胞状态经输出门产生的输出，它不参与本轮细胞状态的保留决策，把它当作输入属于因果倒置。",
      "tags": [
        "LSTM",
        "遗忘门",
        "细胞状态"
      ],
      "chapter": "深度学习与神经网络",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q63b5bff2e2",
      "no": 9,
      "type": "single",
      "stem": "在梯度下降训练过程中，使用以下哪个激活函数不容易产生梯度消失问题？",
      "options": [
        {
          "key": "A",
          "text": "Sigmoid 函数"
        },
        {
          "key": "B",
          "text": "ReLU 函数"
        },
        {
          "key": "C",
          "text": "tanh 函数"
        },
        {
          "key": "D",
          "text": "Softmax 函数"
        }
      ],
      "answer": [
        "B"
      ],
      "analysis": "ReLU 在正区间的导数恒为 1，误差梯度可以几乎无衰减地逐层回传，所以深层网络中比 Sigmoid、tanh 更不容易发生梯度消失。Sigmoid 导数最大仅 0.25，tanh 导数不超过 1，两者在饱和区导数趋近于 0，多层连乘后梯度迅速衰减；Softmax 通常置于输出层做概率归一化，本身并不用作隐层激活函数。",
      "tags": [
        "ReLU",
        "激活函数",
        "梯度消失"
      ],
      "chapter": "深度学习与神经网络",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q5dc9956bab",
      "no": 10,
      "type": "multiple",
      "stem": "John 在使用 AI 框架实现并行训练时，选择了通过梯度累积的方式进行，以下关于他操作的描述中，错误的是哪几项？",
      "options": [
        {
          "key": "A",
          "text": "为了保证训练结果与原批量训练可以进行对比，梯度累积一般不使用优化器参考"
        },
        {
          "key": "B",
          "text": "梯度累积的实现，不需要进行任何代码的调整"
        },
        {
          "key": "C",
          "text": "PyTorch、MindSpore 等框架实现方式大致相同，都可以直接使用，不需要进行调整"
        },
        {
          "key": "D",
          "text": "对于输入不稳定计算（如动态 batch size）的场景，不适合使用梯度累积"
        }
      ],
      "answer": [
        "A",
        "B",
        "C"
      ],
      "analysis": "梯度累积是把多个小批次的梯度累加后再统一更新一次参数，等价于放大 batch，因此必须改动训练循环，控制 optimizer.step() 与梯度清零的时机，并留意 BatchNorm 等对 batch 规模敏感的算子。选项 D 指出动态 batch size 等场景不适合梯度累积是对的；A 混淆了优化器作用，B、C 称无需调整代码，均与实际不符。",
      "tags": [
        "梯度累积",
        "并行训练",
        "MindSpore"
      ],
      "chapter": "AI 开发框架",
      "difficulty": 4,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qa57530c4fb",
      "no": 11,
      "type": "multiple",
      "stem": "以下哪些选项属于终端设备上所使用的 AI 芯片特征？",
      "options": [
        {
          "key": "A",
          "text": "低成本"
        },
        {
          "key": "B",
          "text": "高功耗"
        },
        {
          "key": "C",
          "text": "高性能"
        },
        {
          "key": "D",
          "text": "低延迟"
        }
      ],
      "answer": [
        "A",
        "D"
      ],
      "analysis": "终端（边缘）设备往往依靠电池供电、成本敏感，且要就地响应用户请求，所以其 AI 芯片的核心特征是低成本与低延迟，通常以牺牲部分算力来换取能效和价格。高功耗是数据中心芯片的特点，题干中的高功耗恰好相反；高性能虽然是所有 AI 芯片的共同追求，但在终端场景下并不是区分性特征，终端更强调够用即可的能效比，因此不选。",
      "tags": [
        "边缘计算",
        "AI 芯片",
        "低功耗设计"
      ],
      "chapter": "AI 芯片与算力",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qea095f2f91",
      "no": 12,
      "type": "multiple",
      "stem": "与 ASIC 芯片相比，以下哪些选项是 FPGA 芯片的特征？",
      "options": [
        {
          "key": "A",
          "text": "实现相同功能时，需要的芯片面积更大"
        },
        {
          "key": "B",
          "text": "相同工艺条件下，功耗更小"
        },
        {
          "key": "C",
          "text": "运行时无需加载配置，可立即运行"
        },
        {
          "key": "D",
          "text": "研发风险较低"
        }
      ],
      "answer": [
        "A",
        "D"
      ],
      "analysis": "FPGA 用可编程逻辑资源拼出电路，实现同一功能需要比 ASIC 多得多的逻辑单元，芯片面积更大；同时它可反复烧写、现场升级，流片环节的风险与成本远低于 ASIC，故研发风险较低。相同工艺下 FPGA 的功耗明显高于专用 ASIC，功耗更小是错的；FPGA 属于掉电易失器件，每次上电都要从外部加载配置比特流，说它无需加载即可运行也是错的。",
      "tags": [
        "FPGA",
        "ASIC",
        "可编程逻辑"
      ],
      "chapter": "AI 芯片与算力",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q0707d8b9da",
      "no": 13,
      "type": "judge",
      "stem": "DeepSeek V3 是一个基于 GPT 结构的多模态模型，较 V2 版本相比，其训练成本和推理速度都有很大的提升。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "F"
      ],
      "analysis": "该说法有两处硬伤：DeepSeek V3 是纯文本的 MoE 架构大语言模型，并非多模态模型，也不属于 GPT 结构家族；与 V2 相比它靠 MoE 与 MLA 等手段大幅降低了训练成本，但推理方面改善的是效率与吞吐，笼统说训练成本和推理速度都很大提升并不准确。判断题只要命题要素出错即判错误。",
      "tags": [
        "DeepSeek V3",
        "MoE",
        "超大规模语言模型"
      ],
      "chapter": "自然语言处理与大模型",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q96bfb10b2d",
      "no": 14,
      "type": "judge",
      "stem": "在随机森林中，基学习器所使用的特征衡量指标需要是基尼系数。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "F"
      ],
      "analysis": "随机森林以决策树为基学习器，而决策树划分节点时既可用基尼指数，也可用信息增益或信息增益率（对应熵），框架默认值因实现而异，例如 scikit-learn 默认基尼、部分实现默认熵，因此把衡量指标限定为基尼系数是错误的。随机森林真正的要点是对样本和特征做随机抽样并投票集成，与必须使用基尼系数无关。",
      "tags": [
        "随机森林",
        "决策树",
        "基尼系数"
      ],
      "chapter": "机器学习基础",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q5529edf5e3",
      "no": 15,
      "type": "judge",
      "stem": "损失函数与激活函数是一类函数。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "F"
      ],
      "analysis": "两者属于完全不同的函数类别：损失函数作用于网络输出与真实标签之间，衡量预测误差、为反向传播提供优化目标，只在训练阶段参与；激活函数作用在神经元的线性加权结果上，通过引入非线性决定该神经元是否及如何被激活，贯穿前向传播并影响推理。把二者归为一类函数混淆了优化目标与非线性变换的作用。",
      "tags": [
        "损失函数",
        "激活函数",
        "反向传播"
      ],
      "chapter": "深度学习与神经网络",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qd2c874c01e",
      "no": 16,
      "type": "judge",
      "stem": "Self-Attention 机制无法捕捉到序列的位置信息，因此在 Transformer 模型中需要添加位置编码。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "T"
      ],
      "analysis": "Self-Attention 对输入序列的排列具有置换等变性，任意交换两个词的位置，只要键值也同步交换，输出结果不变，因此它本身不携带任何顺序或位置信息。Transformer 去掉循环与卷积结构后更是彻底失去了序列顺序线索，必须额外叠加位置编码把位置信息注入词向量，命题成立。",
      "tags": [
        "Self-Attention",
        "Transformer",
        "位置编码"
      ],
      "chapter": "自然语言处理与大模型",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qcb357a9396",
      "no": 17,
      "type": "judge",
      "stem": "MoE 是一种混合专家模型，这种方案可以有效增强模型的容量和能力，同时在推理时能够动态决定哪些专家模型工作。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "T"
      ],
      "analysis": "MoE 在 Transformer 的 FFN 层上并联多个专家，并由门控网络为每个 token 计算路由分数，只激活得分最高的少数专家，因而总参数量可以做到很大而单次计算量基本不变，模型容量和能力得到增强。推理阶段正是靠这个动态路由决定哪些专家参与计算，命题对 MoE 的结构与稀疏激活特性描述准确。",
      "tags": [
        "MoE",
        "门控网络",
        "稀疏激活"
      ],
      "chapter": "自然语言处理与大模型",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q1e535a9adc",
      "no": 18,
      "type": "judge",
      "stem": "在 RNN 中，每一时刻隐藏状态的权重都保持一致，这样可以减少网络的参数量。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "T"
      ],
      "analysis": "RNN 在不同时间步复用同一组权重矩阵（输入到隐藏、隐藏到隐藏的参数共享），这既把参数量从随序列长度增长降为固定规模，也使模型能够泛化到训练时未见过的序列长度，命题成立。要注意共享的是权重而非隐藏状态的取值，隐藏状态本身随时间步不断更新，两者不能混为一谈。",
      "tags": [
        "RNN",
        "参数共享",
        "隐藏状态"
      ],
      "chapter": "深度学习与神经网络",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qb40d571ee1",
      "no": 19,
      "type": "judge",
      "stem": "AI 开发框架的功能是对开发者提供网络模型接口，模型训练过程中的前向传播和反向传播需要开发者自己完成。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "F"
      ],
      "analysis": "AI 开发框架提供的不只是网络模型接口，其核心能力是自动微分：开发者用算子搭好网络并定义损失函数后，框架会自动构建计算图并完成前向传播和反向传播，无需手工推导与编写梯度。TensorFlow、PyTorch、MindSpore 均属此类，因此该命题错误。",
      "tags": [
        "自动微分",
        "AI 开发框架",
        "计算图"
      ],
      "chapter": "AI 开发框架",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qddf74a04b1",
      "no": 20,
      "type": "judge",
      "stem": "MindSpore 在构建神经网络时，可以通过继承 Cell 类，并复写 init 方法和 construct 方法实现。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "T"
      ],
      "analysis": "MindSpore 以 Cell 作为网络与算子的基本构建单元，用户定义的网络需继承 nn.Cell，在 __init__ 中声明并初始化子模块与算子，在 construct 中编写前向计算逻辑，框架据此构建计算图并自动求导。这一套 API 风格与 PyTorch 的 Module、forward 对应，命题描述与实际用法一致。",
      "tags": [
        "MindSpore",
        "Cell",
        "自动微分"
      ],
      "chapter": "AI 开发框架",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qe74f553005",
      "no": 21,
      "type": "judge",
      "stem": "CPU 可以通过提高频率的方式提升 AI 计算性能。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "T"
      ],
      "analysis": "CPU 主频越高，单位时间内可执行的指令数越多，通用串行计算的吞吐随之提升，因此提频确实能加快 AI 任务中一部分计算。但 CPU 核心数少、缺少矩阵乘加等专用并行单元，单纯提频会迅速撞上功耗与散热墙，所以大规模 AI 训练仍要靠 GPU、NPU 承担，命题方向本身是成立的。",
      "tags": [
        "CPU",
        "主频",
        "通用计算"
      ],
      "chapter": "AI 芯片与算力",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q9ea8a552d4",
      "no": 22,
      "type": "judge",
      "stem": "与 FPGA 相比，相同工艺下，基于 ASIC 的 AI 芯片功耗更大，因此不适合用于手机等终端设备上。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "F"
      ],
      "analysis": "ASIC 是为特定算法定制流片的专用电路，相同工艺下其面积、功耗和单位算力成本通常都低于需要保留可编程互连资源的 FPGA，所以“功耗更大”这一前提就说反了。手机里的 NPU 正是 ASIC 思路的产物，恰恰说明 ASIC 适合终端部署，后半句的推论也不成立。",
      "tags": [
        "ASIC",
        "FPGA",
        "NPU"
      ],
      "chapter": "AI 芯片与算力",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q3bd6601575",
      "no": 23,
      "type": "judge",
      "stem": "CPU 主要提供通用计算，适合复杂逻辑运算，70% 以上的晶体管用于构建算数逻辑单元、缓存 Cache 和控制单元。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "T"
      ],
      "analysis": "CPU 面向通用计算，依靠分支预测、乱序执行、多级 Cache 等机制处理复杂逻辑与不规则控制流，其晶体管主要投在算术逻辑单元、Cache 和控制单元上，占比可达七成以上。相比之下 GPU 把绝大部分晶体管用于 ALU 以换取并行吞吐，这正是两者定位差异的根源。",
      "tags": [
        "CPU",
        "算术逻辑单元",
        "Cache"
      ],
      "chapter": "AI 芯片与算力",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q38d3363fa0",
      "no": 24,
      "type": "judge",
      "stem": "随着大模型技术发展，大语言模型已经赋能机器人领域，它使机器人不仅能听懂人类指令，还能认识三维世界中的物体。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "T"
      ],
      "analysis": "大语言模型提供语义理解、常识推理与任务规划能力，配合视觉编码器即可让机器人解析人类的自然语言指令，并从图像或点云中识别三维空间中的物体，这正是具身智能的典型技术路线。其关键在于把语言、视觉与动作空间对齐，使机器人从固定程序执行转向开放指令理解。",
      "tags": [
        "大语言模型",
        "具身智能",
        "机器人"
      ],
      "chapter": "AI 应用与行业场景",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qc56f86c05d",
      "no": 25,
      "type": "judge",
      "stem": "理论上，训练时的精度会随着模型复杂度的上升和训练时间的增加不断减小。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "F"
      ],
      "analysis": "训练过程中随迭代增加，训练损失通常持续下降，而精度一般先上升后趋于饱和；模型复杂度过高还会带来过拟合，导致验证精度不升反降。命题用“不断增加”“不断减小”把趋势绝对化，忽略了收敛平台与过拟合两种情形，因此错误。",
      "tags": [
        "过拟合",
        "训练精度",
        "模型复杂度"
      ],
      "chapter": "机器学习基础",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qd50382088c",
      "no": 26,
      "type": "single",
      "stem": "在信用卡欺诈检测场景和动植物物种分类场景中，分别对模型的哪个评估指标要求较高？",
      "options": [
        {
          "key": "A",
          "text": "精准、召回"
        },
        {
          "key": "B",
          "text": "召回率、召回率"
        },
        {
          "key": "C",
          "text": "召回率、精准"
        },
        {
          "key": "D",
          "text": "精准、召回率"
        }
      ],
      "answer": [
        "C"
      ],
      "analysis": "信用卡欺诈样本占比极低且漏检代价高，一次漏判就是直接资金损失，因此优先保证召回率；动植物物种分类中各类样本相对充足，误判会污染数据与后续结论，故更看重精准率。若两者反选，就会出现大量欺诈交易被放过、或被错标的物种大量混入样本库的后果。",
      "tags": [
        "召回率",
        "精准率",
        "欺诈检测"
      ],
      "chapter": "机器学习基础",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q753bb8e14a",
      "no": 27,
      "type": "single",
      "stem": "某工程师在学习了图学习的知识后，对 DeepSeek V2 的模型结构有了以下认知，其中错误的是哪一项？",
      "options": [
        {
          "key": "A",
          "text": "位置编码的作用是为模型提供序列信息"
        },
        {
          "key": "B",
          "text": "Moe 结构可以提升模型效果"
        },
        {
          "key": "C",
          "text": "图学习模型可以分析人类知识"
        },
        {
          "key": "D",
          "text": "transformer block 可以直接堆叠使用"
        }
      ],
      "answer": [
        "C"
      ],
      "analysis": "位置编码为模型注入序列顺序信息，MoE 通过稀疏激活扩大参数规模以提升效果，Transformer block 结构完全一致可循环堆叠，这三项都符合 DeepSeek V2 的实际设计。图学习模型处理的是节点与边构成的图结构数据，与“分析人类知识”并无对应关系，属于概念混用，故该表述错误。",
      "tags": [
        "DeepSeek V2",
        "位置编码",
        "MoE",
        "Transformer"
      ],
      "chapter": "自然语言处理与大模型",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q1634acee4e",
      "no": 28,
      "type": "multiple",
      "stem": "以下哪些选项属于图像识别技术应用场景？",
      "options": [
        {
          "key": "A",
          "text": "无人驾驶"
        },
        {
          "key": "B",
          "text": "安防监控"
        },
        {
          "key": "C",
          "text": "智能机器人"
        },
        {
          "key": "D",
          "text": "机器狗"
        }
      ],
      "answer": [
        "A",
        "B",
        "C",
        "D"
      ],
      "analysis": "无人驾驶依靠摄像头完成车道线、行人与障碍物检测，安防监控做人脸与异常行为识别，智能机器人和机器狗同样通过视觉感知环境以完成抓取、避障与跟随。四者都以从图像中提取语义信息为核心能力，因此凡需让机器“看懂”画面的场景都属于图像识别应用。",
      "tags": [
        "图像识别",
        "无人驾驶",
        "目标检测"
      ],
      "chapter": "计算机视觉",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q9de200047f",
      "no": 29,
      "type": "multiple",
      "stem": "智能家居已经走入我们的生活，AI 可以赋能哪些日常应用？",
      "options": [
        {
          "key": "A",
          "text": "室内监控"
        },
        {
          "key": "B",
          "text": "语音控制家电"
        },
        {
          "key": "C",
          "text": "门锁"
        },
        {
          "key": "D",
          "text": "室内灯光控制"
        }
      ],
      "answer": [
        "A",
        "B",
        "C",
        "D"
      ],
      "analysis": "室内监控依靠视频图像分析实现异常检测与人员识别，语音控制家电需要语音识别加自然语言理解把口令转成控制指令，智能门锁通过人脸、指纹等生物特征识别完成开锁，灯光控制则结合环境传感器与语音指令做自适应调节，四项均为 AI 赋能的智能家居落地应用。",
      "tags": [
        "语音识别",
        "智能家居",
        "生物特征识别"
      ],
      "chapter": "AI 应用与行业场景",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q0472c04f93",
      "no": 30,
      "type": "single",
      "stem": "以下哪一种算法使 AI 在自然语言处理领域获得了重大突破",
      "options": [
        {
          "key": "A",
          "text": "Transformer 架构"
        },
        {
          "key": "B",
          "text": "卷积神经网络"
        },
        {
          "key": "C",
          "text": "循环神经网络"
        },
        {
          "key": "D",
          "text": "信号去噪技术"
        }
      ],
      "answer": [
        "A"
      ],
      "analysis": "Transformer 用自注意力机制替代循环结构，可并行建模任意距离的依赖关系，直接催生了 BERT、GPT 等预训练大模型，是自然语言处理取得突破的关键架构。卷积神经网络擅长处理网格化的图像数据，循环神经网络受限于串行计算与长程依赖衰减，信号去噪则属于传统信号处理手段。",
      "tags": [
        "Transformer",
        "自注意力机制",
        "自然语言处理"
      ],
      "chapter": "自然语言处理与大模型",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q0329b9a0b9",
      "no": 31,
      "type": "single",
      "stem": "某工程师希望通过 AI 模型实现水果图像分类，以下哪项是训练模型时需要使用的数据？",
      "options": [
        {
          "key": "A",
          "text": "水果颜色值"
        },
        {
          "key": "B",
          "text": "水果甜度"
        },
        {
          "key": "C",
          "text": "敲击水果声音数据"
        },
        {
          "key": "D",
          "text": "水果图片"
        }
      ],
      "answer": [
        "D"
      ],
      "analysis": "图像分类模型学习的是像素级的视觉特征，训练样本必须以水果图片为输入并配类别标签，卷积网络才能从中抽取形状、纹理等特征。颜色值只是图像的构成要素之一，单靠 RGB 数值无法区分形状相近的品类；甜度属于味觉指标、敲击声属于听觉信号，它们既不是该任务的输入模态，也难以通过图像采集获得，只能用于其他类型的分类任务。",
      "tags": [
        "图像分类",
        "监督学习",
        "训练数据"
      ],
      "chapter": "计算机视觉",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qc45faa6e4f",
      "no": 32,
      "type": "multiple",
      "stem": "以下哪些芯片可以用来训练 AI 模型",
      "options": [
        {
          "key": "A",
          "text": "CPU"
        },
        {
          "key": "B",
          "text": "GPU"
        },
        {
          "key": "C",
          "text": "XPU"
        },
        {
          "key": "D",
          "text": "NPU"
        }
      ],
      "answer": [
        "A",
        "B",
        "D"
      ],
      "analysis": "AI 训练的核心是前向与反向传播中的大规模矩阵运算，凡具备通用可编程能力的芯片都能承载：CPU 通用性强可跑中小规模训练，GPU 以海量并行核心成为主流选择，NPU 是面向神经网络算子定制的加速器同样可用于训练。XPU 是 Intel 提出的异构计算单元泛称，并非一类成熟的训练硬件，因此不在正确选项内。",
      "tags": [
        "NPU",
        "GPU",
        "异构计算"
      ],
      "chapter": "AI 芯片与算力",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qeb745cfbdc",
      "no": 33,
      "type": "judge",
      "stem": "John 在使用 PyTorch 框架实现 AI 模型训练时，他应该先通过 set_context 设置模型训练相关参数，如设备 ID、计算图模式等",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "F"
      ],
      "analysis": "set_context 是昇腾生态中 MindSpore 或 TF Adapter 一类的接口，用于设置设备 ID、计算图执行模式等，并不属于 PyTorch 原生 API。PyTorch 中设备与运行模式通过 torch.device、torch.cuda 或 torch_npu 指定，训练前不存在调用 set_context 的步骤，故命题张冠李戴，应判断为错误。",
      "tags": [
        "PyTorch",
        "set_context",
        "昇腾"
      ],
      "chapter": "AI 开发框架",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qb088c5df69",
      "no": 34,
      "type": "single",
      "stem": "以下哪个选项不属于 AI 开发框架?",
      "options": [
        {
          "key": "A",
          "text": "PyTorch"
        },
        {
          "key": "B",
          "text": "TensorFlow"
        },
        {
          "key": "C",
          "text": "MindSpore"
        },
        {
          "key": "D",
          "text": "Python"
        }
      ],
      "answer": [
        "D"
      ],
      "analysis": "AI 开发框架指封装了张量计算、自动求导与分布式训练的软件库，PyTorch、TensorFlow、MindSpore 均属此类，并提供从建模到部署的完整工具链。Python 只是一门通用编程语言，是上述框架的主要开发语言和运行环境，本身不具备自动微分与算子调度能力，因此不属于 AI 开发框架。",
      "tags": [
        "PyTorch",
        "TensorFlow",
        "MindSpore"
      ],
      "chapter": "AI 开发框架",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qe478bb2f1a",
      "no": 35,
      "type": "single",
      "stem": "以下哪项任务特性最适合采用 AI Agent 架构来实现?",
      "options": [
        {
          "key": "A",
          "text": "仅涉及简单的数值计算，无需外部接口"
        },
        {
          "key": "B",
          "text": "完全依赖于人类的即时创意和直觉"
        },
        {
          "key": "C",
          "text": "流程固定且决策路径完全可预定义"
        },
        {
          "key": "D",
          "text": "需要频繁执行相同或类似的操作序列"
        }
      ],
      "answer": [
        "D"
      ],
      "analysis": "AI Agent 由大模型负责推理决策，并通过工具调用、规划与记忆形成自主闭环，最适合需要反复执行同类操作序列、可被拆解编排的任务。只做简单数值计算无需外部接口，用普通程序即可完成；流程与决策路径完全预定义时用工作流引擎更稳定廉价；依赖人类即时创意直觉的环节无法交给 Agent 独立闭环。",
      "tags": [
        "AI Agent",
        "工具调用",
        "任务规划"
      ],
      "chapter": "AI 应用与行业场景",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q959324f5a2",
      "no": 36,
      "type": "single",
      "stem": "某工程师想要部署一个大语言模型的应用，可以通过以下哪个选项获取模型?",
      "options": [
        {
          "key": "A",
          "text": "ModelZoo"
        },
        {
          "key": "B",
          "text": "MindSpeed-LLM"
        },
        {
          "key": "C",
          "text": "ModelArts"
        },
        {
          "key": "D",
          "text": "MindSDK"
        }
      ],
      "answer": [
        "A"
      ],
      "analysis": "ModelZoo 是模型仓库，汇集了预训练模型权重、网络结构与推理脚本，开发者可直接下载所需大模型并微调或集成到应用中，是获取模型的主要途径。MindSpeed-LLM 是大模型训练与加速套件，ModelArts 是一站式 AI 开发平台，MindSDK 是推理开发工具包，它们分别解决训练加速、平台托管和推理集成问题，本身不提供可供下载的模型资产。",
      "tags": [
        "ModelZoo",
        "预训练模型",
        "ModelArts"
      ],
      "chapter": "AI 开发框架",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q39ed9d9310",
      "no": 37,
      "type": "single",
      "stem": "关于 AI 技术，以下哪项描述是错误的?",
      "options": [
        {
          "key": "A",
          "text": "AI 框架可以提高工程师实现 AI 模型的效率"
        },
        {
          "key": "B",
          "text": "训练 AI 模型可以不使用数据和 AI 计算芯片"
        },
        {
          "key": "C",
          "text": "训练 AI 模型使用的数据类别可以是图片、文字或者语音"
        },
        {
          "key": "D",
          "text": "AI 模型是从数据中学习，不同类型的任务需要的训练数据也不完全相同"
        }
      ],
      "answer": [
        "B"
      ],
      "analysis": "数据是模型学习的唯一来源，算力芯片是完成参数迭代的物理基础，二者缺一不可，因此宣称训练模型可以不用数据和 AI 计算芯片的描述是错误的。其余三项均为事实：AI 框架通过封装算子与自动求导提升开发效率；训练数据可以是图片、文字或语音等模态；不同任务的数据分布与标注方式也不相同。",
      "tags": [
        "训练数据",
        "算力芯片",
        "AI 框架"
      ],
      "chapter": "AI 概览与发展",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qbadf5ca0d5",
      "no": 38,
      "type": "single",
      "stem": "Agent 的长期记忆通常不包含哪项内容?",
      "options": [
        {
          "key": "A",
          "text": "关键事实与结论的摘要"
        },
        {
          "key": "B",
          "text": "当前会话的全部对话历史"
        },
        {
          "key": "C",
          "text": "稳定用户画像及行为偏好"
        },
        {
          "key": "D",
          "text": "被验证有效的成功规划经验"
        }
      ],
      "answer": [
        "B"
      ],
      "analysis": "长期记忆是跨会话持久化的外部存储，通常只保留关键事实与结论摘要、稳定用户画像与偏好、经实践验证有效的规划经验，以控制检索成本和上下文长度。当前会话的全部对话历史属于短期记忆，保存在上下文窗口内并随会话结束而清空，不会整体写入长期记忆，因此不含该项。",
      "tags": [
        "长期记忆",
        "AI Agent",
        "上下文窗口"
      ],
      "chapter": "自然语言处理与大模型",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q69ab2dbc7b",
      "no": 39,
      "type": "single",
      "stem": "某工程师在训练模型时，可以通过以下哪个工具管理团队的 NPU 算力集群？",
      "options": [
        {
          "key": "A",
          "text": "Mind Edge"
        },
        {
          "key": "B",
          "text": "MindSpeed-LLM"
        },
        {
          "key": "C",
          "text": "MindSpore"
        },
        {
          "key": "D",
          "text": "MindCluster"
        }
      ],
      "answer": [
        "D"
      ],
      "analysis": "MindCluster 是昇腾集群调度与运维工具，提供节点纳管、资源切分、任务调度和故障恢复能力，正是管理团队共享 NPU 算力集群的正确选择。MindSpore 是深度学习训练框架，负责模型构建与分布式执行；MindSpeed-LLM 面向大模型训练加速；Mind Edge 服务边缘侧推理部署，三者都不承担集群资源统一调度职责。",
      "tags": [
        "MindCluster",
        "NPU",
        "集群调度"
      ],
      "chapter": "昇腾 AI 软硬件栈",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qbecaa12efc",
      "no": 40,
      "type": "single",
      "stem": "DeepSeek-R1 是效果最为出众的模型之一，它属于以下哪个范畴的人工智能？",
      "options": [
        {
          "key": "A",
          "text": "通用人工智能"
        },
        {
          "key": "B",
          "text": "超人工智能"
        },
        {
          "key": "C",
          "text": "弱人工智能"
        },
        {
          "key": "D",
          "text": "强人工智能"
        }
      ],
      "answer": [
        "C"
      ],
      "analysis": "按能力范围划分，只擅长特定任务、缺乏自主意识与通用推理的都属于弱人工智能，DeepSeek-R1 虽然在数学推理和代码生成上表现突出，但仍是面向语言任务的专用模型，归入弱人工智能。强人工智能指具备与人类相当的一般智能，通用人工智能与之含义相近，超人工智能则是全面超越人类的假想形态，三者目前均未实现。",
      "tags": [
        "弱人工智能",
        "通用人工智能",
        "DeepSeek-R1"
      ],
      "chapter": "AI 概览与发展",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qa877f66b82",
      "no": 41,
      "type": "single",
      "stem": "以下哪一项是 Transformer 相对于 RNN 的优势？",
      "options": [
        {
          "key": "A",
          "text": "能够实现中英翻译"
        },
        {
          "key": "B",
          "text": "可以理解语音信息"
        },
        {
          "key": "C",
          "text": "能够识别垃圾邮件"
        },
        {
          "key": "D",
          "text": "能够有效地理解更长的文本信息"
        }
      ],
      "answer": [
        "D"
      ],
      "analysis": "Transformer 用自注意力让序列中任意两个位置直接建立连接，依赖路径长度为常数级，因此能有效建模长距离依赖，且可整句并行计算，缓解了 RNN 逐步递推带来的遗忘与串行瓶颈。中英翻译、语音理解和垃圾邮件识别都是 RNN 同样能完成的任务类别，属于任务层面的共性能力，并非 Transformer 的结构性优势。",
      "tags": [
        "Transformer",
        "自注意力",
        "长距离依赖",
        "RNN"
      ],
      "chapter": "自然语言处理与大模型",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q2b16dff344",
      "no": 42,
      "type": "single",
      "stem": "在昇腾 AI 软件栈中，MindStudio 属于以下哪一类别？",
      "options": [
        {
          "key": "A",
          "text": "深度学习框架"
        },
        {
          "key": "B",
          "text": "管理运维工具"
        },
        {
          "key": "C",
          "text": "异构计算架构"
        },
        {
          "key": "D",
          "text": "全流程开发工具链"
        }
      ],
      "answer": [
        "D"
      ],
      "analysis": "MindStudio 是昇腾面向开发者的一站式全流程开发工具链，覆盖算子开发、模型转换、精度比对、性能调优与推理部署等环节，所以归入开发工具链。深度学习框架对应 MindSpore、PyTorch 等；异构计算架构对应 CANN；管理运维工具由 FusionDirector 一类产品承担，三者定位与 MindStudio 不同。",
      "tags": [
        "MindStudio",
        "CANN",
        "昇腾",
        "MindSpore"
      ],
      "chapter": "昇腾 AI 软硬件栈",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q6b4ce0cc50",
      "no": 43,
      "type": "single",
      "stem": "以下关于聚类算法的描述，错误的是哪项？",
      "options": [
        {
          "key": "A",
          "text": "层次聚类可采用“自下向上”的混合策略，也可以采用“自面向下”的分析策略"
        },
        {
          "key": "B",
          "text": "DBSCAN 可以处理不同大小或形状的图，并且不太受噪声和离群点的影响"
        },
        {
          "key": "C",
          "text": "k-means 需要指定聚类簇数 k，并且初始聚类中心对聚类效果影响很大"
        },
        {
          "key": "D",
          "text": "k-means 和 DBSCAM 多次运行都不会产生相同的结果"
        }
      ],
      "answer": [
        "D"
      ],
      "analysis": "层次聚类确有凝聚（自下向上）与分裂（自面向下）两种策略，DBSCAN 基于密度可发现任意形状的簇并识别噪声点，k-means 必须预设簇数 k 且结果受初始中心影响，A、B、C 描述均成立。k-means 在初始中心与样本顺序固定时多次运行结果完全一致，DBSCAN 同样是确定性算法，故 D 的“多次运行都不会产生相同结果”错误。",
      "tags": [
        "k-means",
        "DBSCAN",
        "层次聚类",
        "聚类"
      ],
      "chapter": "机器学习基础",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q782b9889c0",
      "no": 44,
      "type": "single",
      "stem": "全局梯度下降算法、随机梯度下降算法和批量梯度下降算法均属于梯度下降算法。关于其优缺点，以下哪项描述是错误的？",
      "options": [
        {
          "key": "A",
          "text": "全局梯度算法可能无法找到损失函数的最小值"
        },
        {
          "key": "B",
          "text": "批量梯度算法可以达到局部最优"
        },
        {
          "key": "C",
          "text": "全局梯度算法单步计算过程比较耗时"
        },
        {
          "key": "D",
          "text": "随机梯度算法可以找到损失函数的最小值"
        }
      ],
      "answer": [
        "D"
      ],
      "analysis": "随机梯度下降每次只用单个样本估计梯度，噪声大、更新方向震荡，通常只能在最优点附近波动，无法保证找到损失函数最小值，故 D 的描述错误。全量梯度下降单步需遍历全部样本所以耗时长，受非凸地形和学习率限制未必到达全局最小，但能稳定收敛到局部最优，A、B、C 符合其实际特点。",
      "tags": [
        "梯度下降",
        "随机梯度下降",
        "批量梯度下降",
        "损失函数"
      ],
      "chapter": "机器学习基础",
      "difficulty": 4,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q8efa6f4339",
      "no": 45,
      "type": "single",
      "stem": "在卷积神经网络中，ReLU 函数的作用是什么？",
      "options": [
        {
          "key": "A",
          "text": "降低参数量"
        },
        {
          "key": "B",
          "text": "减少特征图尺寸"
        },
        {
          "key": "C",
          "text": "引入非线性元素"
        },
        {
          "key": "D",
          "text": "提取图像边缘"
        }
      ],
      "answer": [
        "C"
      ],
      "analysis": "ReLU 将负值置零、正值线性通过，为卷积层的堆叠提供必需的非线性映射，使网络具备拟合复杂函数的能力，这是它在 CNN 中的核心作用。降低参数量与减小特征图尺寸靠池化和带步长卷积实现，提取图像边缘由卷积核完成，ReLU 只做逐元素激活，不改变特征图尺寸。",
      "tags": [
        "ReLU",
        "激活函数",
        "卷积神经网络",
        "非线性"
      ],
      "chapter": "深度学习与神经网络",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qf45b1f9b29",
      "no": 46,
      "type": "single",
      "stem": "John 会用 PyTorch 实现了一个包含全连接层和 CNN 层的网络结构，以下关于此网络结构的描述正确的是哪个选项？\n\nconv1 = nn.Conv2d(in_channels=3, out_channels=16, kernel_size=3, stride=1, padding=1)\npool = nn.MaxPool2d(kernel_size=2, stride=2, padding=0)\nfc1 = nn.Linear(32 * 8 * 8,128)\nfc2 = nn.Linear(128, 10)\nx = torch.randn (1, 3, 32, 32)\nx = pool(F.relu(conv1(x)))\nx = F.relu(fc1(x))\nx = fc2(x)",
      "options": [
        {
          "key": "A",
          "text": "网络不可以运行，需要加入池化层后才可正常执行"
        },
        {
          "key": "B",
          "text": "网络可以正常运行，可用于多（10）分类任务"
        },
        {
          "key": "C",
          "text": "网络不可执行，需要改变部分隐藏层输出维度后才可执行"
        },
        {
          "key": "D",
          "text": "网络可以运行，可以接受四维的图像数据集输入"
        }
      ],
      "answer": [
        "C"
      ],
      "analysis": "conv1 在 kernel=3、stride=1、padding=1 下输出 16×32×32，经 2×2 最大池化变为 16×16×16，展平后维度是 4096；而 fc1 声明输入为 32×8×8=2048，两者不匹配，前向传播会因维度不一致报错，必须修改隐藏层输入维度才能执行。网络中没有全连接层降维，A 说缺少池化层与代码不符，B、D 忽略了这一维度冲突。",
      "tags": [
        "卷积神经网络",
        "PyTorch",
        "最大池化",
        "张量维度"
      ],
      "chapter": "AI 开发框架",
      "difficulty": 4,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qc3961f8921",
      "no": 47,
      "type": "single",
      "stem": "以下哪个特性是动态计算图相比静态计算图的主要优势之一？",
      "options": [
        {
          "key": "A",
          "text": "更低的内存占用"
        },
        {
          "key": "B",
          "text": "更好的可移植性"
        },
        {
          "key": "C",
          "text": "更高的灵活性"
        },
        {
          "key": "D",
          "text": "更高的执行效率"
        }
      ],
      "answer": [
        "C"
      ],
      "analysis": "动态计算图在每次前向传播时即时构建，允许运行时改变网络结构、使用条件分支并打印中间结果，调试直观，因此灵活性是其最主要优势。静态图采用先定义后执行的方式，便于整体图优化与算子融合，在内存占用、可移植性和执行效率上反而更优，A、B、D 都是静态图的长处。",
      "tags": [
        "动态计算图",
        "静态计算图",
        "PyTorch",
        "TensorFlow"
      ],
      "chapter": "AI 开发框架",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qe2a209432c",
      "no": 48,
      "type": "single",
      "stem": "现在训练 LLM 存在很多挑战，其中联算比失衡指的是以下哪个选项跟不上 LLM 运算量发展？",
      "options": [
        {
          "key": "A",
          "text": "内存容量"
        },
        {
          "key": "B",
          "text": "内存带宽"
        },
        {
          "key": "C",
          "text": "服务器内部互联带宽"
        },
        {
          "key": "D",
          "text": "服务器之间互联带宽"
        }
      ],
      "answer": [
        "C"
      ],
      "analysis": "大模型训练中芯片算力随集群规模快速膨胀，而服务器内部互联带宽（如 PCIe、卡间互联）增速远慢于算力，两者之比失衡使数据传输成为瓶颈，这就是“联算比失衡”的含义。内存容量与内存带宽对应的是“存储墙”，服务器之间互联属于跨节点网络瓶颈，它们是相关但不同的制约因素。",
      "tags": [
        "互联带宽",
        "算力",
        "大模型训练",
        "存储墙"
      ],
      "chapter": "AI 芯片与算力",
      "difficulty": 4,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q4f83a98421",
      "no": 49,
      "type": "multiple",
      "stem": "只有更完善的基础数据服务产业，才是 AI 技术能更好发展的基石。关于数据，以下哪些选项是正确的？",
      "options": [
        {
          "key": "A",
          "text": "数据质量和数量对 AI 发展来说很重要"
        },
        {
          "key": "B",
          "text": "消除数据孤岛现象对 AI 技术拓展很重要"
        },
        {
          "key": "C",
          "text": "消除数据壁垒对 AI 技术发展很重要"
        },
        {
          "key": "D",
          "text": "更安全的数据共享是 AI 技术更好发展的基石之一"
        }
      ],
      "answer": [
        "A",
        "B",
        "C",
        "D"
      ],
      "analysis": "数据是 AI 的燃料：数据的质量与规模直接决定模型能力上限；数据孤岛与行业壁垒使样本难以汇聚，限制了模型泛化与场景拓展；合规安全的数据共享机制则是产业协同的前提，因此四项表述都正确。本题整体考查对数据要素价值的理解，凡有利于提升数据可用性的做法都成立。",
      "tags": [
        "数据质量",
        "数据孤岛",
        "数据共享",
        "数据要素"
      ],
      "chapter": "数据工程与数据处理",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q0f6c05741c",
      "no": 50,
      "type": "multiple",
      "stem": "评判分类模型的 F1 值是以下哪些指标的调和均值？",
      "options": [
        {
          "key": "A",
          "text": "精确度 (precision)"
        },
        {
          "key": "B",
          "text": "准确率 (accuracy)"
        },
        {
          "key": "C",
          "text": "有效率 (validity)"
        },
        {
          "key": "D",
          "text": "召回率 (recall)"
        }
      ],
      "answer": [
        "A",
        "D"
      ],
      "analysis": "F1 值是精确率 precision 与召回率 recall 的调和平均，采用调和平均可以避免两者中任一偏低时被另一高值掩盖，因此只涉及精确率和召回率。准确率 accuracy 衡量整体判对比例，与 F1 是并列而非组成关系；有效率 validity 不是分类模型的评价指标，通常指测量或校验的有效性。",
      "tags": [
        "F1值",
        "精确率",
        "召回率",
        "调和平均"
      ],
      "chapter": "机器学习基础",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q28e6ea38cf",
      "no": 51,
      "type": "multiple",
      "stem": "以下关于决策树的描述中，哪些选项是错误的？",
      "options": [
        {
          "key": "A",
          "text": "ID3, C4.5, CART 等决策树算法都可以用于分类问题"
        },
        {
          "key": "B",
          "text": "ID3, C4.5, CART 等决策树算法都可以用于回归问题"
        },
        {
          "key": "C",
          "text": "纯度的量化指标不包括方差"
        },
        {
          "key": "D",
          "text": "决策树的构造就是进行属性的选择，确定各个特征属性之间的树结构"
        }
      ],
      "answer": [
        "B",
        "C"
      ],
      "analysis": "ID3 与 C4.5 只能处理离散标签的分类任务，只有 CART 通过最小化平方误差同时支持分类与回归，因此 B 的说法错误。纯度度量常用信息熵、信息增益率和基尼系数，回归树也确实用方差（MSE）衡量节点不纯度，故 C 否认方差是错误的。A 正确，三种算法都能完成分类；D 描述的是决策树按属性划分递归建树的过程，同样正确。",
      "tags": [
        "决策树",
        "ID3",
        "CART",
        "基尼系数"
      ],
      "chapter": "机器学习基础",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q1417ee82f4",
      "no": 52,
      "type": "multiple",
      "stem": "机器学习中模型总会存在误差，误差包括哪些部分？",
      "options": [
        {
          "key": "A",
          "text": "偏差"
        },
        {
          "key": "B",
          "text": "数据异常值"
        },
        {
          "key": "C",
          "text": "协方差"
        },
        {
          "key": "D",
          "text": "方差"
        }
      ],
      "answer": [
        "A",
        "D"
      ],
      "analysis": "泛化误差可分解为偏差、方差与不可约噪声三部分：偏差衡量模型预测期望与真实值的偏离，对应欠拟合；方差衡量模型对训练集扰动的敏感度，对应过拟合，二者构成经典的偏差-方差权衡。异常值是数据层面的问题，协方差描述两个变量之间线性相关的方向与程度，二者都不属于误差的组成分量。",
      "tags": [
        "偏差方差分解",
        "泛化误差",
        "过拟合"
      ],
      "chapter": "机器学习基础",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q13e2b260e0",
      "no": 53,
      "type": "multiple",
      "stem": "关于卷积神经网络池化层，以下哪些描述是正确的？",
      "options": [
        {
          "key": "A",
          "text": "池化操作采用扫描窗口实现"
        },
        {
          "key": "B",
          "text": "常用的池化方法有最大池化和平均池化"
        },
        {
          "key": "C",
          "text": "池化层可以减小特征图的尺寸"
        },
        {
          "key": "D",
          "text": "经过池化的特征图一定会变小"
        }
      ],
      "answer": [
        "A",
        "B",
        "C"
      ],
      "analysis": "池化层用滑动窗口在特征图上扫描，对窗口内取值做最大值或平均值聚合，形成最大池化与平均池化两种常用形式，步长大于 1 时可压缩特征图尺寸、减少后续参数量并带来一定的平移不变性。D 错在“一定”：当步长为 1 并配合补零时，池化后特征图尺寸可以保持不变，尺寸是否缩小由步长与填充共同决定。",
      "tags": [
        "池化层",
        "最大池化",
        "平均池化",
        "感受野"
      ],
      "chapter": "深度学习与神经网络",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qa39cfee9dc",
      "no": 54,
      "type": "multiple",
      "stem": "如果深度神经网络出现了梯度消失或梯度爆炸问题，以下哪些选项是常用的缓解方式？",
      "options": [
        {
          "key": "A",
          "text": "使用 Relu 激活函数"
        },
        {
          "key": "B",
          "text": "随机欠采样"
        },
        {
          "key": "C",
          "text": "正则化"
        },
        {
          "key": "D",
          "text": "梯度剪切"
        }
      ],
      "answer": [
        "A",
        "D"
      ],
      "analysis": "ReLU 在正半轴导数恒为 1，能避免 Sigmoid/Tanh 在深层链式求导中的梯度衰减，是缓解梯度消失的常用手段；梯度剪切把超过阈值的梯度按比例缩放，专门抑制梯度爆炸，二者从两端共同作用。正则化通过约束权重大小抑制过拟合，与梯度消失或爆炸的成因无关；随机欠采样用于处理类别不平衡，也不是针对梯度的措施。",
      "tags": [
        "梯度消失",
        "梯度爆炸",
        "ReLU",
        "梯度剪切"
      ],
      "chapter": "深度学习与神经网络",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q2eaf30e49f",
      "no": 55,
      "type": "multiple",
      "stem": "以下哪些结构属于 LSTM？",
      "options": [
        {
          "key": "A",
          "text": "记忆门"
        },
        {
          "key": "B",
          "text": "输出门"
        },
        {
          "key": "C",
          "text": "输入门"
        },
        {
          "key": "D",
          "text": "遗忘门"
        }
      ],
      "answer": [
        "B",
        "C",
        "D"
      ],
      "analysis": "LSTM 通过三个门控调节信息流动：输入门决定当前候选状态有多少写入记忆单元，遗忘门控制历史信息的保留比例，输出门决定当前时刻对外输出的隐状态，另有记忆单元沿时间步传递长期信息。选项中的“记忆门”并不存在，LSTM 的长期记忆由 cell state 承载而非某个独立门控，属于典型的名称混淆项。",
      "tags": [
        "LSTM",
        "遗忘门",
        "输入门",
        "门控机制"
      ],
      "chapter": "深度学习与神经网络",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qff4cd77d13",
      "no": 56,
      "type": "multiple",
      "stem": "John 在使用 AI 框架构建并训练模型时，选择了通过静态图的方式进行，以下关于他操作的描述中，错误的是哪几项？",
      "options": [
        {
          "key": "A",
          "text": "模型训练完成以后，可以进行跨平台的应用部署"
        },
        {
          "key": "B",
          "text": "为了保证网络各层之间的维度可以进行计算，随时输出一些中间结果作为参考"
        },
        {
          "key": "C",
          "text": "对于输入不确定性高（如动态 batch size）的任务，不适合使用静态图"
        },
        {
          "key": "D",
          "text": "Pytorch、MindSpore 等框架默认为静态图模式，他可以直接使用，不需要做其他配置"
        }
      ],
      "answer": [
        "B",
        "D"
      ],
      "analysis": "静态图需先定义完整计算图再启动会话执行，因此不能像动态图那样随时打印任意中间张量，只能显式取回指定节点的结果，B 的描述有误。PyTorch 默认采用动态图（Eager）执行，MindSpore 也以 PyNative 动态图为主，故 D 声称二者默认静态图、无需配置是错误的。A 与 C 成立：静态图便于固化模型跨平台部署，但对动态 batch 等输入不确定性支持较差。",
      "tags": [
        "静态图",
        "动态图",
        "PyTorch",
        "MindSpore"
      ],
      "chapter": "AI 开发框架",
      "difficulty": 4,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q457e49cd87",
      "no": 57,
      "type": "multiple",
      "stem": "以下对数据的操作中可以增加模型泛化能力的有哪些选项？",
      "options": [
        {
          "key": "A",
          "text": "对图片数据进行裁剪、反转操作"
        },
        {
          "key": "B",
          "text": "复制当前数据，增加数据量"
        },
        {
          "key": "C",
          "text": "对文字类数据进行随机删除"
        },
        {
          "key": "D",
          "text": "对音频类数据添加噪声"
        }
      ],
      "answer": [
        "A",
        "C",
        "D"
      ],
      "analysis": "对图片裁剪翻转、对文本随机删词、对音频添加噪声都属于数据增强，通过构造语义不变的扰动样本扩大数据分布覆盖，抑制模型死记训练集，从而提升泛化能力。B 只是复制已有样本，没有引入任何新信息，模型面对的分布没有变化，对泛化没有帮助，反而可能因重复采样加剧过拟合。",
      "tags": [
        "数据增强",
        "泛化能力",
        "过拟合"
      ],
      "chapter": "数据工程与数据处理",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q8088cacb27",
      "no": 58,
      "type": "multiple",
      "stem": "使用 AI 芯片训练模型时，对芯片以下哪些能力要求较高？",
      "options": [
        {
          "key": "A",
          "text": "可扩展性"
        },
        {
          "key": "B",
          "text": "芯片面积"
        },
        {
          "key": "C",
          "text": "算力"
        },
        {
          "key": "D",
          "text": "精度"
        }
      ],
      "answer": [
        "A",
        "C",
        "D"
      ],
      "analysis": "训练阶段需要反复进行大规模矩阵运算并更新参数，因此对芯片的算力、数值精度（如 FP16 混合精度）以及多卡互联的可扩展性要求最高，这三者直接决定训练速度与能扩展到的模型规模。芯片面积主要影响成本与功耗密度，并不是衡量训练能力的直接指标，也不属于题目所问的能力要求。",
      "tags": [
        "AI 芯片",
        "算力",
        "混合精度",
        "可扩展性"
      ],
      "chapter": "AI 芯片与算力",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q217d54fd1c",
      "no": 59,
      "type": "multiple",
      "stem": "从数据收集开始全流程开发一个 AI 服务包含以下哪些流程？",
      "options": [
        {
          "key": "A",
          "text": "数据处理"
        },
        {
          "key": "B",
          "text": "推理部署"
        },
        {
          "key": "C",
          "text": "应用评估"
        },
        {
          "key": "D",
          "text": "模型训练"
        }
      ],
      "answer": [
        "A",
        "B",
        "C",
        "D"
      ],
      "analysis": "一个完整的 AI 服务从数据收集开始，通常要经过数据清洗与标注等数据处理、特征构造、模型训练与调优、推理部署上线，以及上线后的应用评估与迭代，四者构成闭环。A、B、C、D 分别对应该闭环中的数据处理、推理部署、应用评估和模型训练环节，都是全流程中不可或缺的部分。",
      "tags": [
        "AI 服务全流程",
        "推理部署",
        "模型训练"
      ],
      "chapter": "AI 应用与行业场景",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q4186948d89",
      "no": 60,
      "type": "multiple",
      "stem": "以下哪些选项是构建知识图谱的主要步骤？",
      "options": [
        {
          "key": "A",
          "text": "确定领域"
        },
        {
          "key": "B",
          "text": "信息抽取"
        },
        {
          "key": "C",
          "text": "获取数据"
        },
        {
          "key": "D",
          "text": "数据加密"
        }
      ],
      "answer": [
        "A",
        "B",
        "C"
      ],
      "analysis": "构建知识图谱通常先确定领域以界定知识边界，再获取结构化与非结构化数据，随后进行实体、关系、属性等信息抽取，并配合知识融合与质量校验形成三元组网络。数据加密属于信息安全中的传输与存储保护手段，与图谱的知识建模流程无关，因此不属于构建知识图谱的主要步骤。",
      "tags": [
        "知识图谱",
        "信息抽取",
        "实体关系"
      ],
      "chapter": "自然语言处理与大模型",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q403c227548",
      "no": 61,
      "type": "judge",
      "stem": "异常数据在模型训练过程中不需要删除，大量的异常数据可以提升模型的泛化能力。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "F"
      ],
      "analysis": "异常数据通常是偏离正常分布的离群点，会扭曲损失函数的梯度方向，使模型去拟合噪声，因此训练前一般要清洗、剔除或修正。泛化能力来自学习数据真实分布的规律，而不是靠堆砌异常样本；把“异常数据”与“数据增强”混为一谈是本命题出错的关键。",
      "tags": [
        "异常值",
        "数据清洗",
        "泛化能力"
      ],
      "chapter": "数据工程与数据处理",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q0a439df777",
      "no": 62,
      "type": "judge",
      "stem": "前馈神经网络接收前一层的输出，并输出给下一层。采用一种单向多层结构，每一层包含若干个神经元，同一层的神经元之间没有互相连接，层间信息的传送只沿一个方向进行。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "T"
      ],
      "analysis": "前馈神经网络是单向多层结构，信息从输入层经隐藏层逐层传向输出层，同层神经元之间互不连接，也不存在跨层的反馈回路，这正是“前馈”的含义。它与循环神经网络的区别在于后者存在跨时刻的反馈连接，能够处理序列依赖。命题描述准确。",
      "tags": [
        "前馈神经网络",
        "多层感知机",
        "激活函数"
      ],
      "chapter": "深度学习与神经网络",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qae25371e81",
      "no": 63,
      "type": "judge",
      "stem": "当前 AI 开发框架动态计算图和静态计算图语法兼容，可以直接进行相互转换。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "F"
      ],
      "analysis": "动态图以命令式逐行执行、便于调试，静态图先定义后运行、便于全局优化，两者的语法与执行模型并不兼容。PyTorch 的 torch.jit.script、TensorFlow 的 tf.function 都要求在语法受限的子集内改写才能得到静态图，转换是有限制的，谈不上“直接相互转换”。",
      "tags": [
        "动态计算图",
        "静态计算图",
        "PyTorch"
      ],
      "chapter": "AI 开发框架",
      "difficulty": 4,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q4061b638c3",
      "no": 64,
      "type": "judge",
      "stem": "AI 芯片会针对矩阵运算做加速设计。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "T"
      ],
      "analysis": "AI 芯片的主要负载是神经网络中的大规模矩阵乘加运算，因此普遍采用脉动阵列、张量核心等专用单元提高吞吐并降低访存开销，这是它区别于通用 CPU、GPU 通用流水线的关键设计取向。命题正确。",
      "tags": [
        "矩阵运算",
        "AI 芯片",
        "脉动阵列"
      ],
      "chapter": "AI 芯片与算力",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q85e7481734",
      "no": 65,
      "type": "judge",
      "stem": "AscendCL 可以基于第三方框架开发推理类应用，但是需要通过 ATC 工具先对模型进行转换。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "T"
      ],
      "analysis": "AscendCL 是昇腾提供的应用开发接口，用于在昇腾硬件上完成推理等任务，但基于 TensorFlow、PyTorch 等第三方框架训练得到的模型不能直接运行，需先用 ATC 工具将其转换为昇腾专用的 .om 离线模型，再由 AscendCL 加载执行。命题正确。",
      "tags": [
        "AscendCL",
        "ATC",
        "OM 模型"
      ],
      "chapter": "昇腾 AI 软硬件栈",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q1a12719aa3",
      "no": 66,
      "type": "multiple",
      "stem": "以下哪个选项是归并排序的基本思想？",
      "options": [
        {
          "key": "A",
          "text": "找一个较小的数，把所有的数和这个数比较把小的移到小的序列上"
        },
        {
          "key": "B",
          "text": "把它分成两个个数大致相同的子数组，对这两个子数组分别采用归并排序的方法排序"
        },
        {
          "key": "C",
          "text": "得到原序列之后，选一个枢轴，把小于这个枢轴的放左边，大于一个枢轴的放右边"
        },
        {
          "key": "D",
          "text": "把它分成两个个数大致相同的子数组，然后再把这两个子数组合并"
        }
      ],
      "answer": [
        "B",
        "D"
      ],
      "analysis": "归并排序采用分治策略：先把序列分成两个规模大致相等的子数组，对子数组递归排序，再把两个有序子数组合并为整体有序序列，对应 B 与 D 两个步骤。A 描述的是选择排序逐轮挑出最小元素的做法，C 描述的是快速排序按枢轴分区的过程，二者都是易混的排序思想，与归并无关。",
      "tags": [
        "归并排序",
        "分治法",
        "快速排序"
      ],
      "chapter": "算法与数据结构",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q4befc3ff8a",
      "no": 67,
      "type": "multiple",
      "stem": "以下哪些选项不能用于聚类任务？",
      "options": [
        {
          "key": "A",
          "text": "DNN"
        },
        {
          "key": "B",
          "text": "k-means"
        },
        {
          "key": "C",
          "text": "DBSCAN"
        },
        {
          "key": "D",
          "text": "PCA"
        }
      ],
      "answer": [
        "A",
        "D"
      ],
      "analysis": "k-means 按距离迭代更新簇中心，DBSCAN 基于密度发现任意形状的簇，二者都是典型的无监督聚类算法。DNN 通常用于有监督的分类与回归任务，需要标签指导训练，不能直接完成聚类；PCA 是主成分分析，属于线性降维技术，只做特征空间的投影而不划分簇，因此 A、D 不能用于聚类任务。",
      "tags": [
        "k-means",
        "DBSCAN",
        "PCA"
      ],
      "chapter": "机器学习基础",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qd14318338a",
      "no": 68,
      "type": "single",
      "stem": "以下哪个选项是知识蒸馏的基本思想？",
      "options": [
        {
          "key": "A",
          "text": "构建一个较小的网络，将复杂网络的有用信息提取出来迁移到这个网络上"
        },
        {
          "key": "B",
          "text": "评估原始模型中每个神经元对输出的贡献量，剔除贡献量较小的神经元"
        },
        {
          "key": "C",
          "text": "评估原始模型中每个神经元对输出的贡献量，对贡献量较小的神经元采用更低位宽的数据类型表示"
        },
        {
          "key": "D",
          "text": "模型训练完成之后，设置一个阈值，删除低于这个阈值的权重参数，得到一个参数量较小的新网络"
        }
      ],
      "answer": [
        "A"
      ],
      "analysis": "知识蒸馏的核心是让轻量的学生网络在训练时同时拟合真实标签与教师网络输出的软标签，借助软标签中蕴含的类别间相似度信息，把大模型学到的泛化能力迁移到小模型，对应选项 A。B 是按贡献度剔除神经元的剪枝，C 是对低贡献神经元采用低比特表示的量化，D 是按权重阈值裁剪连接的权重剪枝，三者都只是压缩原网络，没有知识迁移。",
      "tags": [
        "知识蒸馏",
        "模型剪枝",
        "量化"
      ],
      "chapter": "深度学习与神经网络",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qf2d014ad4d",
      "no": 69,
      "type": "single",
      "stem": "以下关于 CPU 低时延设计的描述，错误的是哪一个选项？",
      "options": [
        {
          "key": "A",
          "text": "有很多 ALU 和很少 Cache，缓存合并访问 DRAM，降低时延"
        },
        {
          "key": "B",
          "text": "高时钟频率降低时延"
        },
        {
          "key": "C",
          "text": "强大的 ALU 单元，可在很短时钟周期完成计算"
        },
        {
          "key": "D",
          "text": "复杂逻辑控制单元，多分支程序可通过分支预测能力降低时延"
        }
      ],
      "answer": [
        "A"
      ],
      "analysis": "CPU 追求低时延依靠大容量多级 Cache 把常用数据留在片上，尽量避免访问 DRAM，因为访存时延远高于片上命中；选项 A 说“很少 Cache、缓存合并访问 DRAM”只会抬高时延，描述错误。B 的高主频、C 的强 ALU 在少数时钟周期完成计算、D 的复杂控制单元与分支预测，都是 CPU 降低时延的典型手段。",
      "tags": [
        "CPU",
        "Cache",
        "分支预测"
      ],
      "chapter": "AI 芯片与算力",
      "difficulty": 4,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q7bacfef42a",
      "no": 70,
      "type": "single",
      "stem": "DeepSeek V3 是主流的大语言模型，它所用到的基础结构是以下哪个选项？",
      "options": [
        {
          "key": "A",
          "text": "transformer block"
        },
        {
          "key": "B",
          "text": "seq2seq"
        },
        {
          "key": "C",
          "text": "CNN"
        },
        {
          "key": "D",
          "text": "LSTM"
        }
      ],
      "answer": [
        "A"
      ],
      "analysis": "DeepSeek V3 是自回归式大语言模型，基础结构是 Transformer 的 decoder block，依靠多头自注意力与前馈网络堆叠建模长距离依赖，并在此基础上引入 MoE 稀疏专家与 MLA 低秩注意力压缩来降低训练和推理成本。seq2seq 是早期的编码器—解码器框架，CNN 擅长局部特征提取，LSTM 依赖递归门控结构，均非其主干。",
      "tags": [
        "Transformer",
        "自注意力",
        "MoE",
        "MLA"
      ],
      "chapter": "自然语言处理与大模型",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q9a6ccbe971",
      "no": 71,
      "type": "single",
      "stem": "Seq2Seq 结构的神经网络一般由编码器和解码器两部分组成，关于该结构描述错误的是哪一项？",
      "options": [
        {
          "key": "A",
          "text": "解码器可以使用 LSTM"
        },
        {
          "key": "B",
          "text": "基于 RNN 的 Seq2Seq 模型并行度较低"
        },
        {
          "key": "C",
          "text": "编码器可以使用 RNN"
        },
        {
          "key": "D",
          "text": "编码器编码得到的中间向量长度不固定，计算复杂"
        }
      ],
      "answer": [
        "D"
      ],
      "analysis": "Seq2Seq 的编码器把整个变长输入序列压缩成一个固定长度的中间语义向量 C，解码器再以它为初始状态逐步生成输出，所以中间向量长度固定、计算复杂度并不随输入长度增长，D 的说法恰好相反。基于 RNN 的编解码需要按时序逐帧递推，无法并行处理整条序列，并行度低。LSTM 与普通 RNN 都可以充当编码器或解码器，因此其余说法成立。",
      "tags": [
        "Seq2Seq",
        "编码器-解码器",
        "LSTM",
        "RNN"
      ],
      "chapter": "自然语言处理与大模型",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q24216680b2",
      "no": 72,
      "type": "single",
      "stem": "某工程师在学习了深度学习知识后，对 DeepSeek V3 的模型结构有以下认知，其中错误的是哪一项？",
      "options": [
        {
          "key": "A",
          "text": "MoE 结构可以提升推理速度"
        },
        {
          "key": "B",
          "text": "transformer block 可以提取数据特征"
        },
        {
          "key": "C",
          "text": "强化学习微调可以对齐人类偏好"
        },
        {
          "key": "D",
          "text": "位置编码的作用是限制输出序列长度"
        }
      ],
      "answer": [
        "D"
      ],
      "analysis": "位置编码的作用是把序列中的先后次序信息注入词向量，使自注意力能够区分不同位置的 token，如何限制输出序列长度无关，限制长度靠的是最大位置数和上下文窗口设置，D 属于概念张冠李戴。MoE 通过稀疏激活只启用部分专家，在总参数量很大的情况下仍能降低单次推理计算量；Transformer block 负责逐层提取语义特征；RLHF 用人类偏好数据微调模型，是常用的对齐手段。",
      "tags": [
        "位置编码",
        "MoE",
        "Transformer",
        "RLHF"
      ],
      "chapter": "自然语言处理与大模型",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qa2e2a1a512",
      "no": 73,
      "type": "single",
      "stem": "以下哪个选项不是 FPGA 架构芯片的特点？",
      "options": [
        {
          "key": "A",
          "text": "开发周期较短"
        },
        {
          "key": "B",
          "text": "峰值计算能力较低"
        },
        {
          "key": "C",
          "text": "可通过编程灵活配置芯片架构"
        },
        {
          "key": "D",
          "text": "量产后成本低"
        }
      ],
      "answer": [
        "D"
      ],
      "analysis": "FPGA 的单元逻辑由片上可编程互连和查找表决定，用户可以通过编程灵活配置芯片架构，无需流片即可反复修改，因此开发周期短，但可编程开销使其峰值算力低于 ASIC。量产后成本低是 ASIC 的特点：ASIC 定制电路固定、不能重配置、开发周期长且流片费用高，只有大批量生产才能摊薄成本，FPGA 在小批量场景下反而单价更高，所以 D 不是 FPGA 的特点。",
      "tags": [
        "FPGA",
        "ASIC",
        "可重构计算"
      ],
      "chapter": "AI 芯片与算力",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q29cb46e18f",
      "no": 74,
      "type": "multiple",
      "stem": "以下哪些选项不是决策树用于划分节点的依据？",
      "options": [
        {
          "key": "A",
          "text": "信息增益率"
        },
        {
          "key": "B",
          "text": "频率"
        },
        {
          "key": "C",
          "text": "方差"
        },
        {
          "key": "D",
          "text": "期望"
        }
      ],
      "answer": [
        "B",
        "D"
      ],
      "analysis": "决策树分裂节点时要挑选让子节点纯度提升最大的特征，ID3 用信息增益，C4.5 用信息增益率，CART 分类用基尼指数、回归用平方误差，其变体也可用方差衡量子集标签的离散程度，因此信息增益率和方差都可能作为划分依据。频率只是某个特征取值出现的次数占比，期望是随机变量的平均值，二者都不能度量分裂后的纯度变化，不是划分准则。",
      "tags": [
        "决策树",
        "信息增益率",
        "基尼指数",
        "CART"
      ],
      "chapter": "机器学习基础",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q7ec6f8b05b",
      "no": 75,
      "type": "multiple",
      "stem": "以下关于大模型和小模型的对比描述正确的有哪些选项？",
      "options": [
        {
          "key": "A",
          "text": "小模型在部署和使用上更加灵活"
        },
        {
          "key": "B",
          "text": "行业大模型通常使用微调的方式训练"
        },
        {
          "key": "C",
          "text": "使用大模型的数据集训练小模型，小模型也会产生涌现"
        },
        {
          "key": "D",
          "text": "小模型可以使用思维链技术来提升准确度"
        }
      ],
      "answer": [
        "A",
        "B"
      ],
      "analysis": "小模型参数量少、显存与算力门槛低，在端侧和私有环境部署上更灵活，所以 A 对；行业大模型通常以通用大模型为底座，用行业数据做微调而非从零预训练，B 对。思维链依赖模型自身的推理能力，小模型照搬反而可能不如直接回答，D 错；涌现能力是模型规模跨过阈值后才出现的现象，与训练数据是否来自大模型无关，C 错。",
      "tags": [
        "涌现能力",
        "微调",
        "思维链",
        "大模型"
      ],
      "chapter": "自然语言处理与大模型",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qd4916bac51",
      "no": 76,
      "type": "multiple",
      "stem": "在昇腾 AI 处理器中，AI Core 的存储控制单元可以完成以下哪些操作？",
      "options": [
        {
          "key": "A",
          "text": "转置"
        },
        {
          "key": "B",
          "text": "补零"
        },
        {
          "key": "C",
          "text": "解压缩"
        },
        {
          "key": "D",
          "text": "Img2Col"
        }
      ],
      "answer": [
        "A",
        "B",
        "C",
        "D"
      ],
      "analysis": "AI Core 的存储控制单元（MTE）除负责在片外内存与片上缓存之间搬运数据外，还能在搬运过程中顺带完成数据整形：转置用于调整矩阵维度顺序，补零用于对齐矩阵乘法的分块边界，解压缩用于还原压缩存储的权重与特征图，Img2Col 则把卷积窗口展开成矩阵以便 Cube 单元做矩阵乘法。因此四项都是它的职责。",
      "tags": [
        "昇腾AI处理器",
        "AI Core",
        "存储控制单元",
        "Img2Col"
      ],
      "chapter": "昇腾 AI 软硬件栈",
      "difficulty": 4,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q4e668b2aa8",
      "no": 77,
      "type": "multiple",
      "stem": "昇腾 AI 处理器包含 AI Core 模块，这个模块包含以下哪些选项？",
      "options": [
        {
          "key": "A",
          "text": "矩阵计算单元"
        },
        {
          "key": "B",
          "text": "存储控制单元"
        },
        {
          "key": "C",
          "text": "指令发射模块"
        },
        {
          "key": "D",
          "text": "寄存器"
        }
      ],
      "answer": [
        "A",
        "B",
        "C",
        "D"
      ],
      "analysis": "昇腾 AI Core 采用计算、存储、控制分离的三段式结构：计算部分包含矩阵计算单元（Cube）、向量计算单元（Vector）和标量计算单元（Scalar），存储部分包含存储控制单元以及输入、输出、权重等片上缓存，控制部分包含指令发射模块、总线接口和寄存器等，负责取指与调度。因此矩阵计算单元、存储控制单元、指令发射模块和寄存器都被涵盖在内。",
      "tags": [
        "昇腾AI处理器",
        "AI Core",
        "Cube单元",
        "寄存器"
      ],
      "chapter": "昇腾 AI 软硬件栈",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q3cbc2c98f8",
      "no": 78,
      "type": "multiple",
      "stem": "某工程师想要部署 DeepSeek V3 模型进行推理，他需要考虑以下哪些问题？",
      "options": [
        {
          "key": "A",
          "text": "微调数据"
        },
        {
          "key": "B",
          "text": "是否使用量化 / 量化方式"
        },
        {
          "key": "C",
          "text": "模型结构"
        },
        {
          "key": "D",
          "text": "设备显存 / 内存容量"
        }
      ],
      "answer": [
        "B",
        "C",
        "D"
      ],
      "analysis": "推理部署面对的首要约束是显存：参数量与激活值决定权重和 KV Cache 占多大空间，所以必须先了解模型结构并评估设备的显存或内存容量，再决定采用 INT8/INT4 等哪种量化方式以及张量并行切分策略，三者相互制约。微调数据只服务于训练或微调阶段，纯推理不需要准备训练样本，故此选项不属于部署推理要考虑的问题。",
      "tags": [
        "模型量化",
        "显存占用",
        "KV Cache",
        "推理部署"
      ],
      "chapter": "AI 芯片与算力",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q5c381d41e1",
      "no": 79,
      "type": "multiple",
      "stem": "当使用机器学习建立模型的过程中，以下哪些属于必备的操作？",
      "options": [
        {
          "key": "A",
          "text": "特征选择"
        },
        {
          "key": "B",
          "text": "数据获取"
        },
        {
          "key": "C",
          "text": "超参数调节"
        },
        {
          "key": "D",
          "text": "模型构建"
        }
      ],
      "answer": [
        "A",
        "B",
        "C",
        "D"
      ],
      "analysis": "一个完整的机器学习工程链路缺一不可：先获取并清洗数据，再通过特征选择与变换把原始属性加工成对目标有判别力的输入，然后选择合适的算法构建模型并训练参数，训练完成后还要调节学习率、树深、正则系数等超参数来平衡欠拟合与过拟合。四个选项分别对应这条链路上的必要环节，都属于必备操作。",
      "tags": [
        "特征选择",
        "超参数调优",
        "数据获取",
        "建模流程"
      ],
      "chapter": "机器学习基础",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q55abe628e8",
      "no": 80,
      "type": "multiple",
      "stem": "深度学习中，数据增强是一种有效防止过拟合的方法。以下关于数据增强的描述中，正确的有哪几项？",
      "options": [
        {
          "key": "A",
          "text": "在图像分类任务中对图片进行旋转、缩放"
        },
        {
          "key": "B",
          "text": "语音识别任务中对输入数据添加随机噪声"
        },
        {
          "key": "C",
          "text": "NLP 中复制同一个词多次进行训练"
        },
        {
          "key": "D",
          "text": "在图像分类任务中调节图片亮度或对比度"
        }
      ],
      "answer": [
        "A",
        "B",
        "D"
      ],
      "analysis": "数据增强的核心是在不改变样本语义标签的前提下扩充数据分布：图像分类里做旋转、缩放、裁剪属于几何变换增强，调节亮度与对比度属于色彩变换增强，语音识别里添加随机噪声则能提升模型对噪声环境的鲁棒性，三者都有效且标签不变。而把同一个词复制多次只是人为拉高词频，既不引入新信息还会破坏真实的词分布，反而加剧过拟合，不属于数据增强。",
      "tags": [
        "数据增强",
        "过拟合",
        "图像变换",
        "语音识别"
      ],
      "chapter": "深度学习与神经网络",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qe93594aa60",
      "no": 81,
      "type": "judge",
      "stem": "昇腾 AI 处理器只提供了 DDR 接口，可以外接 DDR4 内存。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "F"
      ],
      "analysis": "昇腾 AI 处理器并非只提供 DDR 接口，除 DDR 控制器外还集成了 HCCS 等片间高速互联接口，并支持 LPDDR4X 等多种内存类型。DDR 接口只是外部存储访问通道之一，用于挂载内存、提供高带宽数据搬运，它与片上计算单元、互联接口共同构成完整数据通路。命题把“提供 DDR 接口”绝对化为“只提供”，故为错误。",
      "tags": [
        "昇腾AI处理器",
        "HCCS",
        "DDR控制器"
      ],
      "chapter": "昇腾 AI 软硬件栈",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q40626644ac",
      "no": 82,
      "type": "judge",
      "stem": "SVM、k-NN 和 k-means 都属于非参数模型。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "F"
      ],
      "analysis": "k-NN 与 k-means 确实属于非参数模型，二者不预设固定的参数形式，模型复杂度随样本规模增长。但 SVM 属于参数模型，其决策边界由权重与支持向量显式确定，训练完成后参数量固定，属于典型的参数模型。命题把 SVM 一并归入非参数模型，混淆了两类模型的定义，故错误。",
      "tags": [
        "SVM",
        "k近邻",
        "k-means",
        "非参数模型"
      ],
      "chapter": "机器学习基础",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q37b14dbff3",
      "no": 83,
      "type": "judge",
      "stem": "数据降维的目的是减少数据量，增加模型的准确度。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "F"
      ],
      "analysis": "降维的核心目的是消除特征冗余、缓解维度灾难，进而降低存储与计算开销，并便于高维数据可视化。但降维必然损失部分信息，并不必然提升模型准确度，甚至可能因丢弃有效特征而导致精度下降。命题把“减少数据量”与“提高准确度”直接等同，故为错误。",
      "tags": [
        "数据降维",
        "维度灾难",
        "主成分分析"
      ],
      "chapter": "数据工程与数据处理",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qb34b980640",
      "no": 84,
      "type": "judge",
      "stem": "Sigmoid、tanh 和 Softsign 这些激活函数在网络层数加深时，都不能避免梯度消失的问题。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "T"
      ],
      "analysis": "Sigmoid、tanh 与 Softsign 都属于饱和型激活函数，其导数在输入绝对值较大时趋近于零，且导数上界小于 1。网络层数加深后，反向传播中多层导数连乘会使梯度呈指数衰减，无法避免梯度消失。只有 ReLU 及其变体在正区间导数恒为 1，能有效缓解该问题，故命题正确。",
      "tags": [
        "激活函数",
        "梯度消失",
        "Sigmoid",
        "tanh"
      ],
      "chapter": "深度学习与神经网络",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qc6f948acbb",
      "no": 85,
      "type": "judge",
      "stem": "机器学习是深度学习的一部分，人工智能也是深度学习的一部分。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "F"
      ],
      "analysis": "三者的包含关系应为人工智能包含机器学习、机器学习包含深度学习，深度学习是机器学习中的一个子领域。命题把包含方向完全颠倒，把机器学习说成深度学习的子集，又把人工智能也说成深度学习的子集。正确表述是深度学习属于机器学习、机器学习属于人工智能，故命题错误。",
      "tags": [
        "人工智能",
        "机器学习",
        "深度学习"
      ],
      "chapter": "AI 概览与发展",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q038f99c42d",
      "no": 86,
      "type": "single",
      "stem": "AI 的发展取决于诸多因素，其中 AI 学习能力的提升得益于以下哪个选项的发展？",
      "options": [
        {
          "key": "A",
          "text": "传感器"
        },
        {
          "key": "B",
          "text": "算法"
        },
        {
          "key": "C",
          "text": "芯片"
        },
        {
          "key": "D",
          "text": "数据"
        }
      ],
      "answer": [
        "B"
      ],
      "analysis": "芯片提供算力、数据提供训练素材、传感器负责感知输入，它们解决的是“能否计算、拿什么学习”的问题。而学习能力的提升直接取决于算法本身的进步，如从传统机器学习到深度神经网络、注意力机制的演进，使模型能够拟合更复杂的规律。算法决定了模型学习能力的上限。",
      "tags": [
        "算法",
        "算力",
        "训练数据"
      ],
      "chapter": "AI 概览与发展",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q50c207f359",
      "no": 87,
      "type": "single",
      "stem": "自然语言处理的应用场景不包括以下哪一个选项？",
      "options": [
        {
          "key": "A",
          "text": "图像识别"
        },
        {
          "key": "B",
          "text": "机器翻译"
        },
        {
          "key": "C",
          "text": "文本分类"
        },
        {
          "key": "D",
          "text": "舆情分析"
        }
      ],
      "answer": [
        "A"
      ],
      "analysis": "机器翻译、文本分类与舆情分析处理的都是文本数据，是自然语言处理的典型应用，分别对应序列转换、文本归类与情感倾向挖掘。图像识别处理的是像素图像，依赖卷积等视觉模型完成分类或检测，归属计算机视觉领域。因此不属于 NLP 应用场景的是图像识别。",
      "tags": [
        "自然语言处理",
        "机器翻译",
        "文本分类",
        "计算机视觉"
      ],
      "chapter": "自然语言处理与大模型",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "qf79327ae66",
      "no": 88,
      "type": "single",
      "stem": "以下关于数据预处理的描述中，哪个选项是错误的？",
      "options": [
        {
          "key": "A",
          "text": "数据清理包含填充缺失值，发现并消除噪声数据及异常点"
        },
        {
          "key": "B",
          "text": "数据降维简化数据属性，避免维度爆炸"
        },
        {
          "key": "C",
          "text": "通过主成分分析来增强数据特征的可解释性"
        },
        {
          "key": "D",
          "text": "数据标准化通过标准化数据来减少噪声，并提高模型准确性"
        }
      ],
      "answer": [
        "C"
      ],
      "analysis": "主成分分析把原始特征线性组合成若干新的主成分，这些成分是原特征的重新投影，其物理含义被削弱，可解释性反而下降，因此“增强可解释性”的说法错误。数据清理确实包含缺失值填充与噪声、异常点处理，降维可简化属性、避免维度爆炸，标准化也能减少量纲影响以提升模型表现。",
      "tags": [
        "主成分分析",
        "数据清洗",
        "数据标准化",
        "数据降维"
      ],
      "chapter": "数据工程与数据处理",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q95f911a191",
      "no": 89,
      "type": "single",
      "stem": "模型构建流程的正确步骤是以下哪个选项？①.验证模型 ②.分割数据 ③.用户反馈数据优化模型 ④.训练模型 ⑤.部署模型 ⑥.测试模型",
      "options": [
        {
          "key": "A",
          "text": "2->4->1->3->6->5"
        },
        {
          "key": "B",
          "text": "2->4->3->1->5->6"
        },
        {
          "key": "C",
          "text": "2->4->3->1->6->5"
        },
        {
          "key": "D",
          "text": "2->4->1->6->5->3"
        }
      ],
      "answer": [
        "D"
      ],
      "analysis": "建模流程应先划分数据集，再训练模型，随后用验证集验证并调参，再用测试集评估最终泛化能力，通过后部署上线，上线后基于用户反馈持续迭代优化。用户反馈属于部署之后的迭代环节，不能插在验证与测试之间；验证必须先于测试，部署必须在测试通过之后。",
      "tags": [
        "数据集划分",
        "模型训练",
        "模型部署",
        "验证集"
      ],
      "chapter": "机器学习基础",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q39a6d5f00e",
      "no": 90,
      "type": "single",
      "stem": "关于反向传播，以下描述错误的是哪一项？",
      "options": [
        {
          "key": "A",
          "text": "反向传播可以结合梯度下降算法更新网络权重"
        },
        {
          "key": "B",
          "text": "反向传播指的是误差通过网络反向传播"
        },
        {
          "key": "C",
          "text": "反向传播只能在前馈神经网络中运用"
        },
        {
          "key": "D",
          "text": "反向传播会使用激活函数的梯度"
        }
      ],
      "answer": [
        "C"
      ],
      "analysis": "反向传播本质是用链式法则从输出层向输入层逐层求梯度，必然要计算激活函数的导数，并通常与梯度下降结合来更新权重。说它“只能”用于前馈网络是错误的，循环神经网络借助时间反向传播、卷积网络同样依赖自动求导使用该算法，它是通用的梯度求解方法。",
      "tags": [
        "反向传播",
        "链式法则",
        "梯度下降",
        "激活函数"
      ],
      "chapter": "深度学习与神经网络",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q4d2728472e",
      "no": 91,
      "type": "single",
      "stem": "输入一个 32×32 的图像，用大小为 5×5 的卷积核进行步长为 1 的卷积计算，输出的图像尺寸为以下哪个选项？",
      "options": [
        {
          "key": "A",
          "text": "23×23"
        },
        {
          "key": "B",
          "text": "28×23"
        },
        {
          "key": "C",
          "text": "28×28"
        },
        {
          "key": "D",
          "text": "29×29"
        }
      ],
      "answer": [
        "C"
      ],
      "analysis": "卷积输出边长由公式 (输入尺寸−卷积核尺寸+2×填充)/步长+1 决定，本题无填充、步长为1，故 (32−5)/1+1=28，得到 28×28。23×23 相当于把填充按负值处理即 32−5−4，属于误算；28×23 尺寸不对称，在方形输入与方形核下不可能出现；29×29 通常来自按 (32−3)+? 或错误地加了两次填充，方向不对。",
      "tags": [
        "卷积计算",
        "步长",
        "特征图尺寸"
      ],
      "chapter": "深度学习与神经网络",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q69ad6876c9",
      "no": 92,
      "type": "single",
      "stem": "以下哪一项是张量 [[[1,2],[3,4]],[[5,6],[7,8]],[[9,10],[11,12]]] 的正确形状？",
      "options": [
        {
          "key": "A",
          "text": "[3,2,2]"
        },
        {
          "key": "B",
          "text": "[3,2,3]"
        },
        {
          "key": "C",
          "text": "[2,3,2]"
        },
        {
          "key": "D",
          "text": "[2,2,3]"
        }
      ],
      "answer": [
        "A"
      ],
      "analysis": "张量形状按最外层到最内层的嵌套长度依次读取：最外层有 3 个二维矩阵，每个矩阵含 2 行，每行 2 个元素，因此形状为 [3,2,2]，即 3 个 2×2 矩阵。其余选项均颠倒了维度的读取顺序，例如 [2,2,3] 是把最内层长度误当成最外层，[2,3,2] 与 [3,2,3] 则是混淆了矩阵个数与行数或列数，可数出括号层级后逐一排除。",
      "tags": [
        "张量形状",
        "多维数组",
        "NumPy"
      ],
      "chapter": "机器学习基础",
      "difficulty": 1,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q0cdb0886e8",
      "no": 93,
      "type": "single",
      "stem": "昇腾大模型解决方案提供了全流程的工具，以下哪个工具可用于性能调优？",
      "options": [
        {
          "key": "A",
          "text": "MindIE"
        },
        {
          "key": "B",
          "text": "MindSpore"
        },
        {
          "key": "C",
          "text": "MindStudio"
        },
        {
          "key": "D",
          "text": "MindSpeed"
        }
      ],
      "answer": [
        "C"
      ],
      "analysis": "MindStudio 是昇腾的一站式开发工具链，集成算子开发、模型转换、精度比对与 Profiling 性能分析，可用于性能调优。MindIE 面向大模型推理服务化部署，MindSpore 是深度学习框架，MindSpeed 是大模型训练加速套件，三者主要解决训练与推理的框架、加速和部署问题，并非性能调优工具。",
      "tags": [
        "MindStudio",
        "MindIE",
        "MindSpeed",
        "性能调优"
      ],
      "chapter": "昇腾 AI 软硬件栈",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q0ea6ab4b38",
      "no": 94,
      "type": "single",
      "stem": "在神经网络训练过程中，使用以下哪些激活函数不容易产生梯度消失的现象？",
      "options": [
        {
          "key": "A",
          "text": "Swish 函数"
        },
        {
          "key": "B",
          "text": "Tanh 函数"
        },
        {
          "key": "C",
          "text": "ReLU 函数"
        },
        {
          "key": "D",
          "text": "Sign 函数"
        }
      ],
      "answer": [
        "C"
      ],
      "analysis": "ReLU 在正半轴导数恒为 1，梯度可原样向后传递，因此不易出现梯度消失，这也是它取代 Sigmoid 类激活函数的原因。Tanh 在饱和区导数趋近于 0，深层网络中梯度会逐层衰减；Sign 函数几乎处处导数为 0，根本无法有效回传梯度。Swish 属于平滑的非饱和激活函数，常作为 ReLU 的改进被比较，但本选项组合中不易梯度消失的是 ReLU。",
      "tags": [
        "ReLU",
        "梯度消失",
        "激活函数",
        "Tanh"
      ],
      "chapter": "深度学习与神经网络",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q48e8007c18",
      "no": 95,
      "type": "multiple",
      "stem": "某工程师使用一个全连接神经网络实现了 10 分类任务，此网络有 2 层隐藏层，每层均有 32 个神经元，输出层有 10 个神经元，输入层有 20 个神经元。现在需要修改此网络结构以实现 2 分类任务，以下哪些修改不能实现该功能？",
      "options": [
        {
          "key": "A",
          "text": "增加一层隐藏层，神经元数为 16，并将输出层神经元数量修改为 2"
        },
        {
          "key": "B",
          "text": "将隐藏层和输出层神经元数量减半"
        },
        {
          "key": "C",
          "text": "减少输入层神经元数量"
        },
        {
          "key": "D",
          "text": "减少一层隐藏层，将剩下的隐藏层神经元数量减半"
        }
      ],
      "answer": [
        "B",
        "C",
        "D"
      ],
      "analysis": "把多分类改为二分类，关键是让输出层适配二分类判别形式，如 1 个神经元配 Sigmoid 或 2 个神经元配 Softmax。选项 B 把输出层减半为 5 个神经元，类别数与标签仍不匹配；选项 C 减少输入层神经元只是改变输入特征维度，与输出类别数无关；选项 D 只调整隐藏层而不动输出层，10 个输出仍然对应 10 类。只有 A 把输出层改为 2 个神经元，因而可行。",
      "tags": [
        "全连接神经网络",
        "二分类",
        "Softmax",
        "输出层设计"
      ],
      "chapter": "深度学习与神经网络",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q8ed73e789c",
      "no": 96,
      "type": "multiple",
      "stem": "John 想要使用 PyTorch 实现一个用于机器翻译的模型，以下关于他操作描述正确的有哪些选项？",
      "options": [
        {
          "key": "A",
          "text": "重载__init__方法用于模型初始化"
        },
        {
          "key": "B",
          "text": "重载 backward 方法用于定义自动微分过程"
        },
        {
          "key": "C",
          "text": "重载 construct 方法用于定义前向计算过程"
        },
        {
          "key": "D",
          "text": "构建的模型类应该继承 nn.Module"
        }
      ],
      "answer": [
        "A",
        "D"
      ],
      "analysis": "PyTorch 通过继承 nn.Module 来定义模型类，并在 __init__ 中初始化各层与参数，这两步是构建机器翻译模型的必需操作。自动微分由 autograd 机制根据前向计算图自动完成，无需也不应重载 backward 方法；前向过程需实现的是 forward 方法，construct 是 MindSpore 等框架的写法，在 PyTorch 中并不存在。",
      "tags": [
        "PyTorch",
        "nn.Module",
        "autograd",
        "forward"
      ],
      "chapter": "AI 开发框架",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q513710d486",
      "no": 97,
      "type": "judge",
      "stem": "大的模型在工业应用时会有运行效率的问题，所以为了保证效率，模型越小越好。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "F"
      ],
      "analysis": "命题错误。模型大小需要在精度与效率之间权衡，一味追求小模型会导致表达能力和精度下降，无法满足业务指标；工业应用中应根据算力、时延、成本与精度要求选择合适规模的模型，并常用剪枝、量化、蒸馏等手段在可接受精度损失下压缩模型，而不是笼统地认为越小越好。",
      "tags": [
        "模型压缩",
        "量化",
        "知识蒸馏",
        "推理效率"
      ],
      "chapter": "AI 概览与发展",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q0d5eaff932",
      "no": 98,
      "type": "judge",
      "stem": "朴素贝叶斯算法假设样本特征之间相互独立，且对于样本缺失值较为敏感。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "F"
      ],
      "analysis": "命题错误。朴素贝叶斯的条件独立性假设确实存在，但后半句不成立：该算法对缺失值并不敏感，因为缺失特征在计算条件概率时不参与连乘，相当于被自动忽略，缺失数据较多时性能依然稳健。真正敏感的是特征间的强相关性，一旦独立性假设被破坏，概率估计会产生较大偏差。",
      "tags": [
        "朴素贝叶斯",
        "条件独立性假设",
        "缺失值"
      ],
      "chapter": "机器学习基础",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q25e1911555",
      "no": 99,
      "type": "judge",
      "stem": "同一个模型，训练比推理要求的硬件性能更高。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "T"
      ],
      "analysis": "命题正确。训练阶段既要前向计算又要反向传播，需要保存中间激活值以计算梯度并更新参数，显存占用和计算量都远大于只做前向的推理阶段，因此对硬件算力、显存容量和互联带宽的要求更高。推理可以通过量化、剪枝、批处理等方式降低资源需求，反向传播则是训练无法回避的开销。",
      "tags": [
        "训练与推理",
        "反向传播",
        "显存占用",
        "算力需求"
      ],
      "chapter": "AI 芯片与算力",
      "difficulty": 2,
      "source": "HCIA一号题库1-100"
    },
    {
      "id": "q468e3e2abf",
      "no": 100,
      "type": "judge",
      "stem": "CANN 中提供了 DVPP 和 AIPP，前者使用昇腾 AI 处理器中的 DVPP 模块对图像进行处理，后者使用 AICore 对图像进行处理。",
      "options": [
        {
          "key": "T",
          "text": "正确"
        },
        {
          "key": "F",
          "text": "错误"
        }
      ],
      "answer": [
        "T"
      ],
      "analysis": "命题正确。DVPP 是昇腾 AI 处理器内的数字视觉预处理硬件模块，擅长视频编解码、图像缩放与格式转换，通过专用硬件完成图像处理且不占用 AI 计算资源；AIPP 是 AI 预处理，在模型推理入口利用 AICore 的矩阵运算能力完成归一化、色域转换等工作，使数据可直接送入网络计算。两者分工互补，题干描述与之一致。",
      "tags": [
        "CANN",
        "DVPP",
        "AIPP",
        "AICore"
      ],
      "chapter": "昇腾 AI 软硬件栈",
      "difficulty": 3,
      "source": "HCIA一号题库1-100"
    }
  ]
};

export default bank;
