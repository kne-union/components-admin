import { Typography } from 'antd';
import classnames from 'classnames';
import style from '../style.module.scss';

/**
 * 可复制的等宽文本（URL、ID、密钥）
 * 默认宽度跟随所在容器，超长省略并在悬停时展示全文；wrap 时完整换行展示（详情页、结果弹窗）
 */
const CopyText = ({ value, children, className, wrap }) => {
  if (value == null || value === '') {
    return <span className={style['muted']}>-</span>;
  }
  const text = String(value);
  return (
    <Typography.Text
      className={classnames(style['copy-text'], { [style['is-wrap']]: wrap }, className)}
      copyable={{ text }}
      ellipsis={wrap ? false : { tooltip: text }}
    >
      {children ?? text}
    </Typography.Text>
  );
};

export default CopyText;
