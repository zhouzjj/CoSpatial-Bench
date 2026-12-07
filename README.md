# Do Large VLMs Understand Spatial Relations? Benchmarking Omni-relation Spatial Understanding



[![Project Page](https://img.shields.io/badge/Project-Website-blue)](https://zhouzjj.github.io/CoSpatial-Bench/)
[![Paper PDF](https://img.shields.io/badge/Paper-PDF-red)](https://arxiv.org/pdf/2612.02015)
[![Dataset: Hugging Face](https://img.shields.io/badge/Dataset-Hugging_Face-yellow)](https://huggingface.co/datasets/ucas-jason/CoSpatial-Bench)

<img src="images/teaser.jpg" alt="One target admits several valid spatial descriptions. The complete answer set is A, B, C, E." width="100%">

The closed laptop has four valid descriptions with different reference objects and levels of detail: **{A, B, C, E}**. Selecting one correct description does not recover the complete answer set.

**CoSpatial-Bench** evaluates whether vision-language models can recognize **all and only the valid spatial descriptions of one target** within a supplied candidate set. A model may correctly locate an object relative to one reference object while missing another valid relation or accepting an unsupported description. Our multi-select task makes both omissions and false selections visible.

**Authors:** Jiajing Zhou<sup>1,6,&#42;</sup>, Guoqing Ma<sup>2,&#42;</sup>, Shangpin Peng<sup>3</sup>, Weinong Wang<sup>4,‡</sup>, Takashi Isobe<sup>5</sup>, Jun Yu<sup>1</sup>, Xin Li<sup>6,†</sup>, Wenjie Pei<sup>1,†</sup>.

&#42; Equal contribution (co-first authors) · † Corresponding authors · ‡ Project lead

<details>
<summary>Affiliations</summary>

1. Harbin Institute of Technology, Shenzhen
2. The Chinese University of Hong Kong, Shenzhen
3. The Hong Kong University of Science and Technology
4. Xi'an Jiaotong University
5. Tsinghua University
6. Peng Cheng Laboratory

</details>

## Features

- **Complete valid-set recognition:** Select every supported description of a fixed target while excluding unsupported alternatives, across different spatial relations and reference objects.
- **Human-reviewed benchmark:** 495 Base questions with 2,000 ordinary candidate descriptions, including single-answer, multi-answer, and none-of-the-above cases.
- **Paired evaluation:** Each Base question has an Augmented counterpart that changes referring expressions, viewpoints, or spatial conditions.
- **Complementary metrics:** Exact Match (EM), Error-Free Coverage (EFC), and False Selection Rate (FSR) distinguish complete recognition, valid partial coverage, and false acceptance.
- **Diagnostic and training studies:** The paper evaluates 13 VLMs, analyzes six models with staged caption support and trajectory-based attribution, and compares SFT and GRPO rewards on Qwen3.5-4B.

## Release Status

| Resource | Status |
| --- | --- |
| Interactive project page | [Website](https://zhouzjj.github.io/CoSpatial-Bench/) · [Source](docs/) |
| Paper / arXiv link | Available: [arXiv:2612.02015](https://arxiv.org/abs/2612.02015) · [PDF](https://arxiv.org/pdf/2612.02015) |
| Benchmark data | Available on [Hugging Face](https://huggingface.co/datasets/ucas-jason/CoSpatial-Bench) |

## Dataset

The benchmark data are available on **[ucas-jason/CoSpatial-Bench](https://huggingface.co/datasets/ucas-jason/CoSpatial-Bench)**. Browse and download the released files from the [Hugging Face dataset repository](https://huggingface.co/datasets/ucas-jason/CoSpatial-Bench/tree/main).

The paper reports the following dataset sizes:

| Component | Questions | Ordinary candidates | Purpose |
| --- | ---: | ---: | --- |
| Base | 495 | 2,000 | Original complete-set evaluation |
| Augmented | 495 | 2,021 | Paired evaluation under three transformations |
| TCR-QAS training pool | 1,786 | 8,288 | Separate training data for SFT and GRPO |

Candidate counts exclude **"None of the above options is correct."** Base and Augmented form 495 question pairs. The training pool is separate from the benchmark.

### Augmented Variants

- **Attribute-based reference:** Replace the target name with an attribute or functional description.
- **Person-centered viewpoint:** Express spatial relations in a depicted person's body-centered reference frame.
- **Counterfactual horizontal mirror:** Ask about a reflected scene while leaving the displayed image unchanged.

Each variant is evaluated against its own reviewed gold answer set.

## Evaluation Protocol

Each input contains an image, a question, and the full candidate list, including the none-of-the-above option. The model returns a JSON object with `reasoning` followed by `selected_options`; scoring uses the final selected set.

A description is valid when its material claims are supported by the image and it answers the question under the applicable reference frame. Different valid descriptions may use different reference objects or levels of specificity.

| Metric | Direction | Definition |
| --- | :---: | --- |
| **Exact Match (EM)** | Higher | Percentage of questions whose selected set exactly matches the gold set. |
| **Error-Free Coverage (EFC)** | Higher | Mean fraction of the gold set recovered by a nonempty selection containing no incorrect option; otherwise zero. |
| **False Selection Rate (FSR)** | Lower | Selected incorrect ordinary options divided by all incorrect ordinary options, pooled across questions. |

All scores are on a **0–100 scale**. EM and EFC include the none-of-the-above option; FSR excludes it. Selecting none of the above alone receives full EM and EFC credit when every ordinary option is incorrect. Empty or invalid responses receive zero EM and EFC.

Main results use **option-order seed 42** and 495 questions per variant.

## Main Results

<img src="images/base_em_ranking.png" alt="Exact Match rankings for 13 VLMs on the Base benchmark." width="100%">

**Base benchmark:** Exact Match (EM) on 495 questions with option-order seed 42. Higher is better. The dashed line is the mean of 10,000 random runs (**9.68%**).

- **Complete recognition remains difficult.** The best EM is **33.13%** on both Base and Augmented, achieved by Gemini 3.8 Flash High and Claude Opus 5.5 High, respectively.
- **Correct selections can still be incomplete.** On **53.9% of multi-answer Base questions**, Gemini 3.8 Flash selects a nonempty, error-free subset but omits other valid descriptions.
- **Equal EM can hide different errors.** Qwen3.8-27B and Doubao Seed 2.0 Pro High both score **27.47 EM** on Base, but their EFC/FSR profiles differ substantially. Complete-set accuracy alone does not reveal the balance between omissions and false acceptance.

<details>
<summary>Full results for all 13 VLMs</summary>

| Model | Base EM ↑ | Base EFC ↑ | Base FSR ↓ | Augmented EM ↑ | Augmented EFC ↑ | Augmented FSR ↓ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Gemini 3.8 Flash High | 33.13 | 49.94 | 19.50 | 27.88 | 45.74 | 16.73 |
| Qwen3.8-Max | 32.93 | 41.08 | 42.21 | 32.12 | 41.66 | 38.01 |
| Claude Opus 5.5 High | 31.52 | 42.67 | 38.08 | 33.13 | 44.05 | 31.14 |
| GPT-6 Astra High | 30.91 | 39.16 | 44.99 | 26.67 | 33.69 | 48.74 |
| Doubao Seed 2.0 Pro High | 27.47 | 42.33 | 18.06 | 25.25 | 39.22 | 16.25 |
| Qwen3.8-27B | 27.47 | 36.95 | 42.52 | 25.25 | 39.37 | 30.08 |
| Gemini 3.1 Pro High | 27.27 | 41.12 | 30.44 | 28.89 | 42.73 | 23.60 |
| GPT-6 Sol High | 26.87 | 35.73 | 52.84 | 27.47 | 35.18 | 45.55 |
| GPT-5.6 Sol High | 25.86 | 32.48 | 57.69 | 26.46 | 32.24 | 52.71 |
| Kimi K3 High | 25.05 | 36.43 | 44.89 | 25.05 | 37.41 | 34.72 |
| Qwen3.5-4B | 18.99 | 30.89 | 39.42 | 18.38 | 28.04 | 39.26 |
| Qwen3-VL-8B Thinking | 14.95 | 27.65 | 38.70 | 15.56 | 30.39 | 33.66 |
| Qwen3-VL-8B Instruct | 11.52 | 27.22 | 36.02 | 9.90 | 25.15 | 31.24 |

</details>

### Post-training with PEFC

**Penalized Error-Free Coverage (PEFC)** rewards error-free coverage and assigns graded negative feedback to false selections. It also penalizes empty or invalid outputs and incorrect selections of none of the above.

In the paper's Qwen3.5-4B comparison, PEFC improves EM and EFC while reducing FSR relative to both the EM and EFC rewards. Its gains combine better complete-set recognition with lower false acceptance.

| Method | EM ↑ | EFC ↑ | FSR ↓ |
| --- | ---: | ---: | ---: |
| Base Model | 18.99 | 30.89 | 39.42 |
| Answer-only SFT | 19.14 | 29.64 | 46.75 |
| GRPO (EM) | 18.79 | 26.79 | 50.77 |
| GRPO (EFC) | 20.40 | 28.78 | 49.74 |
| GRPO (PEFC) | 22.02 | 32.70 | 36.22 |

These results are evaluated on Base. SFT reports mean single-response scores over eight samples per question.

## Citation

If you use CoSpatial-Bench in your research, please cite our [paper](https://arxiv.org/abs/2612.02015):

```bibtex
@misc{zhou2026cospatialbench,
  title  = {Do Large VLMs Understand Spatial Relations? Benchmarking Omni-relation Spatial Understanding},
  author = {Jiajing Zhou and Guoqing Ma and Shangpin Peng and Weinong Wang and Takashi Isobe and Jun Yu and Xin Li and Wenjie Pei},
  year          = {2026},
  eprint        = {2612.02015},
  archivePrefix = {arXiv},
  url           = {https://arxiv.org/abs/2612.02015}
}
```
