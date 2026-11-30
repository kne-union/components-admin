import CardList from '../../MailGateway/CardList';
import CardActions from './CardActions';

/**
 * BizUnit 列表的移动端 / 卡片视图：卡片底部动作取自 BizUnit 操作列。
 * BizUnit 操作列 getValueOf 返回 { list }，MailGateway CardList 只认 children，直接用会丢掉卡片操作。
 */
const createCardRenders = renderItem => {
  const withActions =
    ({ columns, context }) =>
    item => {
      const card = renderItem(item);
      if (card.actions) return card;
      const optionsColumn = (columns || []).find(column => column?.name === 'options');
      const list = optionsColumn?.getValueOf?.(item, { context })?.list;
      return list?.length ? Object.assign({}, card, { actions: <CardActions list={list} /> }) : card;
    };
  return {
    renderMobile: props => <CardList {...props} renderItem={withActions(props)} />,
    renderCard: props => <CardList {...props} layout="card" renderItem={withActions(props)} />
  };
};

export default createCardRenders;
