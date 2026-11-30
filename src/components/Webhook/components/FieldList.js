import classnames from 'classnames';
import style from '../style.module.scss';

/**
 * 详情字段网格：标签在上、值在下
 * items: [{ label, value, full }]，full 占满整行；column 为每行列数（移动端自动单列）
 */
const FieldList = ({ items, column = 2 }) => (
  <dl className={style['field-list']} style={{ '--field-column': column }}>
    {items.filter(Boolean).map(item => (
      <div key={item.label} className={classnames(style['field-item'], { [style['is-full']]: item.full })}>
        <dt>{item.label}</dt>
        <dd>{item.value == null || item.value === '' ? <span className={style['muted']}>-</span> : item.value}</dd>
      </div>
    ))}
  </dl>
);

export default FieldList;
