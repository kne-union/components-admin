import { Tag } from 'antd';

/** 与表格 status 列同一套 { type, text }，用于卡片、详情页标题等非表格位置 */
const StatusTag = ({ type = 'default', text }) => (
  <Tag color={type} bordered={false}>
    {text}
  </Tag>
);

export default StatusTag;
