import { App } from 'antd';
import { useAudit } from '../components/hooks';
import { StatusTag } from '../components/ui';
import { getEnum } from '../schema';
import { requestApi, toText } from '../utils';
import style from '../style.module.scss';

export const getIssueTitle = issue => toText(issue.title || [issue.name, issue.message].filter(Boolean).join(': '));

export const IssueTags = ({ issue, showType = true }) => {
  const { formatMessage } = useAudit();
  return (
    <span className={style.issueTags}>
      <StatusTag {...getEnum(formatMessage, 'issueStatus', issue.status)} />
      {issue.regression ? <StatusTag type="warning" text={formatMessage({ id: 'F_regression' })} /> : null}
      {showType && issue.errorType ? <StatusTag text={getEnum(formatMessage, 'errorType', issue.errorType).text} /> : null}
    </span>
  );
};

/** 单个或批量修改问题状态 */
export const useIssueStatus = () => {
  const { apis, ajax, formatMessage } = useAudit();
  const { message } = App.useApp();
  return async (ids, status) => {
    if (!ids.length) return false;
    const { ok, data } = await requestApi(ajax, apis.issue?.status, { data: { ids, status } });
    if (!ok) return false;
    message.success(
      formatMessage({ id: 'IssueUpdated' }, { count: data?.updated ?? ids.length, status: getEnum(formatMessage, 'issueStatus', status).text })
    );
    return true;
  };
};
