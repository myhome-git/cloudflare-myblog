export default function() {
    return {
        items: [
            {
                label: () => '关键字',
                prop: 'searchText',
                type: 'input',
                options: {
                    placeholder: '按事件 key / 订单号模糊查询',
                    allowClear: true,
                    pressEnter: true
                }
            }
        ]
    }
}