export default function() {
    return {
        items: [
            {
                label: () => '关键字',
                prop: 'searchText',
                type: 'input',
                options: {
                    placeholder: '按卡密 / 批次模糊查询',
                    allowClear: true,
                    pressEnter: true
                }
            }
        ]
    }
}