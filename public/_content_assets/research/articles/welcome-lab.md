---
title: Welcome Research Lab
date: 2026-03-28
summary: 演示在 Research 文章里直接运行代码。
tags:
  - research
  - reproducibility
---

# 可复现实验示例

本文演示：读者可以在文章中直接运行代码，不必跳转外部平台。

## Python 片段（可运行）

```python
n = int(input())
print(n * (n + 1) // 2)
```

## C 片段（可运行）

```c
#include <stdio.h>

int main() {
  int n;
  scanf("%d", &n);
  printf("%d\\n", n * (n + 1) / 2);
  return 0;
}
```

## 数学公式

$$
\sum_{i=1}^{n} i = \frac{n(n+1)}{2}
$$
