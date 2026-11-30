import { defaultColors } from '@kne/react-box';
import { toRgba } from '../../../utils/dashboard/ui';
import style from '../style.module.scss';

/**
 * 详情页页头卡片：图标 + 标题 + 状态标签 + 关键属性 + 操作
 * meta: [{ label, value }]，值为空的项不展示
 */
const DetailHero = ({ icon, tone = defaultColors.Blue, title, tags, description, meta = [], actions }) => (
  <section className={style['hero']} style={{ '--tone': tone, '--tone-soft': toRgba(tone, 0.1) }}>
    <div className={style['hero-main']}>
      <span className={style['hero-icon']}>{icon}</span>
      <div className={style['hero-body']}>
        <div className={style['hero-title-row']}>
          <h2 className={style['hero-title']}>{title}</h2>
          {tags}
        </div>
        {description ? <div className={style['hero-desc']}>{description}</div> : null}
        <dl className={style['hero-meta']}>
          {meta
            .filter(item => item && item.value != null && item.value !== '')
            .map(item => (
              <div key={item.label} className={style['hero-meta-item']}>
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
        </dl>
      </div>
    </div>
    {actions ? <div className={style['hero-actions']}>{actions}</div> : null}
  </section>
);

export default DetailHero;
