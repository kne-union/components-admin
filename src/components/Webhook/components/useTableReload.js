import { useRef } from 'react';
import { TablePageRender } from '@components/BizUnit';

/**
 * 工具栏自定义按钮（导入、批量恢复等）完成后刷新 BizUnit 列表。
 * BizUnit 只给行内动作与创建按钮注入 onSuccess，这里经 children 渲染拿到表格 ref。
 */
const useTableReload = () => {
  const tableRef = useRef(null);
  return {
    children: renderProps => {
      tableRef.current = renderProps.tableOptions.ref;
      return <TablePageRender {...renderProps} />;
    },
    reload: () => tableRef.current?.current?.reload?.()
  };
};

export default useTableReload;
