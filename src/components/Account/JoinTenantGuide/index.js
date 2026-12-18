import classnames from 'classnames';
import { BankOutlined, LoginOutlined, TeamOutlined, UserAddOutlined } from '@ant-design/icons';
import { useIntl } from '@kne/react-intl';
import withLocale from '../withLocale';
import style from '../Register/style.module.scss';

const steps = [
  { key: 'JoinStepRegister', icon: <UserAddOutlined /> },
  { key: 'JoinStepLogin', icon: <LoginOutlined /> },
  { key: 'JoinStepConfirm', icon: <TeamOutlined /> },
  { key: 'JoinStepEnter', icon: <BankOutlined /> }
];

const JoinTenantGuide = withLocale(() => {
  const { formatMessage } = useIntl();
  const t = id => formatMessage({ id });
  return (
    <div className={style['join-guide']}>
      <div className={style['join-head']}>
        <span className={style['join-badge']}>{t('JoinGuideBadge')}</span>
        <div className={style['join-title']}>{t('JoinGuideTitle')}</div>
        <p className={style['join-desc']}>{t('JoinGuideDesc')}</p>
      </div>
      <ol className={style['join-steps']}>
        {steps.map(({ key, icon }, index) => (
          <li key={key} className={classnames(style['join-step'], index === 0 && style['join-step-current'])}>
            <span className={style['join-node']}>{icon}</span>
            <div>
              <div className={style['join-step-title']}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                {t(key)}
              </div>
              <div className={style['join-step-desc']}>{t(`${key}Desc`)}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
});

export default JoinTenantGuide;
