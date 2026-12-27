// 结构化数据组件，在服务端直接输出 JSON-LD 脚本供搜索引擎解析

interface StructuredDataProps {
  data: unknown;
  id?: string;
}

export default function StructuredData({ data, id }: StructuredDataProps) {
  if (!data || typeof data !== "object") {
    return null;
  }

  // 转义 '<' 防止 JSON 中意外出现 </script> 闭合标签
  const json = JSON.stringify(data).replace(/</g, "\\u003c");

  return (
    <script
      id={id || "structured-data"}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}

interface MultipleStructuredDataProps {
  dataList: unknown[];
}

export function MultipleStructuredData({ dataList }: MultipleStructuredDataProps) {
  if (!Array.isArray(dataList) || dataList.length === 0) {
    return null;
  }

  return (
    <>
      {dataList.map((data, index) => (
        <StructuredData
          key={index}
          data={data}
          id={`structured-data-${index}`}
        />
      ))}
    </>
  );
}
