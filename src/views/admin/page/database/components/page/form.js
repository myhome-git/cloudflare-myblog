export default function() {
    return {
        items: [
            {
                label: () => '搜索内容',
                prop: 'searchText',
                type: 'input',
                options: {
                    placeholder: '请输入内容',
                    allowClear: true,
                    pressEnter: true
                }
            }
        ]
    }
}
