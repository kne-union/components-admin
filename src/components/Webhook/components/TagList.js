import { Flex, Tag } from 'antd';
import style from '../style.module.scss';

const TagList = ({ list, empty = '-' }) => {
  if (!list?.length) {
    return <span className={style['muted']}>{empty}</span>;
  }
  return (
    <Flex wrap="wrap" gap={6}>
      {list.map(item => (
        <Tag key={item} bordered={false} className={style['tag-item']}>
          {item}
        </Tag>
      ))}
    </Flex>
  );
};

export default TagList;
