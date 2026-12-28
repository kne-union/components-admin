import { Tag, Tooltip } from 'antd';
import classnames from 'classnames';
import { useIntl } from '@kne/react-intl';
import { getSourceIcon, SOURCE_TAG_CLASS } from '../constants';
import { formatSyncSourceLabel } from '../syncSourceLabels';
import style from './style.module.scss';

const OrgSourceTag = ({ source }) => {
  const { formatMessage } = useIntl();
  if (!source) {
    return null;
  }
  const label = formatSyncSourceLabel(source, formatMessage);
  return (
    <Tooltip title={formatMessage({ id: 'OrgSourceFrom' }, { source: label })}>
      <Tag className={classnames(style['org-source-tag'], SOURCE_TAG_CLASS)} icon={getSourceIcon(source)} color="processing">
        {label}
      </Tag>
    </Tooltip>
  );
};

export default OrgSourceTag;
