export default function() {
    return {
        items: [
            {
                label: () => '订单号',
                prop: 'searchText',
                type: 'input',
                options: {
                    placeholder: '按我方订单号模糊查询',
                    allowClear: true,
                    pressEnter: true
                }
            }
        ]
    }
}