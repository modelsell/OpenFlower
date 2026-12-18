export const getDesc = (item: Modeling.ModelingInfo | null) => {
  const res: {
    title: string
    value: any
  }[] = []

  if (!item)
    return res

  for (const key in item) {
    switch (key) {
      case 'model':
        res.push({
          title: '模型',
          value: item[key],
        })
        break
    }
  }

  return res
}
