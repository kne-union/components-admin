import CardList from '../MailGateway/CardList';
import CardActions from '../Webhook/components/CardActions';

/** options getValueOf 可能是数组或 { list } */
const normalizeActionList = value => {
  if (Array.isArray(value)) return value;
  if (value?.list && Array.isArray(value.list)) return value.list;
  return null;
};

/**
 * 任务列表移动端 / 卡片视图：底部操作与表格 options 列共用 buildActionList。
 */
const createCardRenders = renderItem => {
  const withActions =
    ({ columns, context }) =>
    item => {
      const card = renderItem(item);
      if (card.actions) return card;
      const optionsColumn = (columns || []).find(column => column?.name === 'options' || column?.renderType === 'options');
      const list = normalizeActionList(optionsColumn?.getValueOf?.(item, { context }));
      return list?.length ? Object.assign({}, card, { actions: <CardActions list={list} /> }) : card;
    };
  return {
    renderMobile: props => <CardList {...props} renderItem={withActions(props)} />,
    renderCard: props => <CardList {...props} layout="card" renderItem={withActions(props)} />
  };
};

export default createCardRenders;
