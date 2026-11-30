import JsonView from '@kne/json-view';
import '@kne/json-view/dist/index.css';
import FieldList from './FieldList';
import style from '../style.module.scss';

/**
 * 弹窗内的记录详情：顶部关键属性 + 若干 JSON 区块
 * fields 同 FieldList items；sections: [{ title, description, data }]，data 为空的区块不展示
 */
const RecordDetail = ({ fields, sections = [] }) => (
  <div className={style['record-detail']}>
    <div className={style['record-summary']}>
      <FieldList items={fields} />
    </div>
    {sections
      .filter(item => item && item.data != null)
      .map(item => (
        <section key={item.title} className={style['record-section']}>
          <div className={style['record-section-head']}>
            <span className={style['record-section-title']}>{item.title}</span>
          </div>
          {item.description ? <div className={style['panel-note']}>{item.description}</div> : null}
          <div className={style['payload']}>
            <JsonView data={item.data} collapsedFrom={3} />
          </div>
        </section>
      ))}
  </div>
);

export default RecordDetail;
