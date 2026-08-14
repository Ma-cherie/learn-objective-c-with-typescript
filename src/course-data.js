(function attach(root) {
  root.ObjCCourse = root.ObjCCourse || {};

  const teachingTopics = [
    'files-and-class-shape',
    'objects-methods-properties',
    'foundation-collections',
    'dynamic-types-and-null',
    'blocks',
    'protocols-and-delegates',
    'ownership-and-categories',
  ];

  const option = (id, label, feedback) => ({ id, label, feedback });
  const item = (id, label, feedback) => ({ id, label, feedback });
  const lesson = (id, title, body, code, tsAnalogy, callout) => ({
    id,
    kind: 'lesson',
    title,
    body,
    code,
    tsAnalogy,
    ...(callout ? { callout } : {}),
  });
  const question = (id, questionType, topic, prompt, config) => ({
    id,
    kind: 'question',
    questionType,
    topic,
    prompt,
    ...config,
  });
  const explain = (nativeMechanism, typeScriptAnalogy) =>
    `Objective-C：${nativeMechanism} TypeScript：${typeScriptAnalogy}`;

  root.ObjCCourse.course = {
    id: 'learn-objective-c-with-typescript',
    title: 'Learn Objective-C with TypeScript',
    subtitle: '用 TypeScript 学 Objective-C',
    chapters: [
      {
        id: 'files-and-class-shape',
        number: 1,
        title: '文件与类的轮廓',
        shortTitle: '类与文件',
        minutes: 18,
        topics: ['files-and-class-shape'],
        cards: [
          lesson('lesson-file-header', '.h 声明公开形状', '头文件用 @interface 声明类名、父类以及供调用方看到的方法和属性。调用方只需导入这份契约。', '#import <Foundation/Foundation.h>\n\n@interface User : NSObject\n@property (nonatomic, copy) NSString *name;\n@end', '它接近导出的 TypeScript interface 或 .d.ts：描述可用形状，不负责方法执行。'),
          lesson('lesson-file-implementation', '.m 实现行为', '实现文件先导入自己的头文件，再用 @implementation 提供方法体；@end 结束实现块。', '#import "User.h"\n\n@implementation User\n- (NSString *)displayName {\n  return self.name;\n}\n@end', '它类似与导出类型配套的 .ts 实现文件，但 Objective-C 通过 @implementation 明确绑定类。'),
          lesson('lesson-file-import-order', '导入与声明顺序', '#import 会处理重复导入。编译器必须先看到声明，才能检查后面的 @implementation 和调用代码。', '#import "User.h"\n\n@interface Admin : User\n@end\n\n@implementation Admin\n@end', '像 TypeScript 先 import 类型再声明 class；只是 Objective-C 把接口块和实现块分开。'),
          question('q-file-1', 'single', 'files-and-class-shape', '公开的 User 类声明通常放在哪里？', {
            options: [option('header', 'User.h', '正确：头文件承载调用方可见的 @interface。'), option('implementation', 'User.m', '.m 主要承载 @implementation 方法体。'), option('package', 'package.json', '它属于 JavaScript 包配置，不参与 Objective-C 类声明。')],
            answer: 'header', hint: '想一想调用方只需看到哪份文件就能知道类的公开形状。', explanation: explain('公开契约通常写在 .h 的 @interface 中，方法体写在 .m 的 @implementation 中。', '可把 .h 类比为导出声明，把 .m 类比为对应的 .ts 实现。'),
          }),
          question('q-file-2', 'match', 'files-and-class-shape', '把类结构与常见文件匹配起来。', {
            items: [item('interface', '@interface User', '这是类的声明块。'), item('impl', '@implementation User', '这是类的实现块。')],
            choices: [option('h', '.h', '头文件通常公开 @interface。'), option('m', '.m', '实现文件通常包含 @implementation。')],
            answer: ['impl:m', 'interface:h'], hint: '一个描述公开形状，一个提供方法体。', explanation: explain('@interface 通常位于 .h，@implementation 通常位于 .m。', '类似把类型声明放在 .d.ts，把可执行代码放在 .ts。'),
          }),
          question('q-file-3', 'multiple', 'files-and-class-shape', '实现 User.m 时，哪些导入写法符合这里的基础结构？', {
            options: [option('foundation', '#import <Foundation/Foundation.h>', '正确：需要 Foundation 类型时导入框架头文件。'), option('user-header', '#import "User.h"', '正确：实现文件应导入自己的声明。'), option('import-m', '#import "User.m"', '不要导入实现文件，这会破坏编译单元边界。'), option('ts-import', 'import { User } from "./User"', '这是 TypeScript 语法，不是 Objective-C 预处理导入。')],
            answer: ['foundation', 'user-header'], hint: '导入声明或框架头，不导入另一个实现文件。', explanation: explain('#import 引入头文件并避免同一头被重复展开；.m 应导入所实现类的 .h。', '用途近似 TypeScript import，但它导入的是编译期声明文本。'),
          }),
          question('q-file-4', 'sequence', 'files-and-class-shape', '按编译器认识并实现一个类的顺序排列。', {
            items: [item('import', '导入 Foundation', '先让基础类型可见。'), item('interface', '写 @interface', '再声明类的形状。'), item('implementation', '写 @implementation', '最后为已声明的类提供实现。')],
            initialOrder: ['interface', 'import', 'implementation'], answer: ['import', 'interface', 'implementation'], hint: '先准备依赖，再声明，最后实现。', explanation: explain('依赖声明必须先可见，随后声明类，最后才能实现该类。', '类似先 import，再写类型/类声明，最后提供实现逻辑。'),
          }),
        ],
      },
      {
        id: 'objects-methods-properties', number: 2, title: '对象、方法与属性', shortTitle: '对象方法', minutes: 20, topics: ['objects-methods-properties'],
        cards: [
          lesson('lesson-object-methods', '实例方法与类方法', '方法声明前的 - 表示发给实例，+ 表示发给类对象。返回类型与参数类型写在括号中。', '- (NSString *)displayName;\n+ (instancetype)defaultUser;', '近似 TypeScript 的实例方法与 static 方法，但符号属于 Objective-C 方法声明语法。'),
          lesson('lesson-object-messages', '发送消息', '调用方法写作 [receiver selector]。带参数的方法把选择子片段和参数交替写出。', 'NSString *name = [user displayName];\n[user updateName:@"Ada" notify:YES];', '可类比 user.displayName() 与 user.updateName("Ada", true)，但选择子完整名称包含参数标签。'),
          lesson('lesson-object-lifecycle', '创建对象与访问属性', 'alloc 分配对象存储，init 完成初始化；属性点语法会转换为 getter 或 setter 消息。', 'User *user = [[User alloc] init];\nuser.name = @"Ada";\nNSLog(@"%@", user.name);', '像 new User() 后访问 getter/setter；Objective-C 把分配和初始化显式分成两条消息。'),
          question('q-object-1', 'single', 'objects-methods-properties', '哪个声明表示 User 实例的方法？', {
            options: [option('instance', '- (NSString *)displayName;', '正确：- 开头的是实例方法。'), option('class', '+ (NSString *)displayName;', '+ 开头的是类方法，接收者应是类对象。'), option('function', 'NSString *displayName(void);', '这是 C 函数声明，不是 Objective-C 方法。')], answer: 'instance', hint: '减号对应对象实例，加号对应类对象。', explanation: explain('- 声明实例方法，消息发送给具体对象；+ 声明类方法，消息发送给类对象。', '可类比普通实例方法与 static 方法。'),
          }),
          question('q-object-2', 'completion', 'objects-methods-properties', '补全“向 user 发送 displayName 消息”的代码。', {
            options: [option('message', '[user displayName]', '正确：方括号内先写接收者，再写选择子。'), option('reverse', '[displayName user]', '顺序反了；第一个位置必须是消息接收者。'), option('class-call', '[User displayName]', '这会向类对象发送消息，不是向 user 实例发送。')], answer: 'message', hint: '格式是 [接收者 选择子]。', explanation: explain('[user displayName] 以 user 为接收者、displayName 为选择子。', '效果近似 user.displayName()，但原生语法强调消息接收者。'),
          }),
          question('q-object-3', 'sequence', 'objects-methods-properties', '按创建并使用 User 的正常顺序排列。', {
            items: [item('alloc', '[User alloc]', '先分配对象存储。'), item('init', '[allocatedUser init]', '再建立有效初始状态。'), item('use', '读取 user.name', '初始化完成后再使用对象。')], initialOrder: ['init', 'alloc', 'use'], answer: ['alloc', 'init', 'use'], hint: '先有存储，再初始化，最后访问。', explanation: explain('alloc 负责分配，init 负责初始化；只有初始化返回对象后才应使用它。', '整体近似 new User() 后访问属性，只是原生过程分两步。'),
          }),
          question('q-object-4', 'spot', 'objects-methods-properties', '哪一行通过属性 setter 把名字改为 Ada？', {
            options: [option('dot', 'user.name = @"Ada";', '正确：点语法会发送 setName: 消息。'), option('local', 'NSString *name = @"Ada";', '这里只创建局部变量，没有修改 user。'), option('compare', '[user.name isEqualToString:@"Ada"]', '这里只比较字符串，没有调用 setter。')], answer: 'dot', hint: '寻找左侧是对象属性的赋值表达式。', explanation: explain('属性点语法不是直接字段语法；赋值会调用 setter，读取会调用 getter。', '看起来像 TypeScript 属性访问，但可对应显式 accessor。'),
          }),
        ],
      },
      {
        id: 'foundation-collections', number: 3, title: 'Foundation 与集合', shortTitle: '集合', minutes: 20, topics: ['foundation-collections'],
        cards: [
          lesson('lesson-foundation-literals', '常用对象字面量', 'NSString、NSArray、NSDictionary 可以用 @ 前缀字面量创建；集合元素必须是对象。', 'NSString *name = @"Ada";\nNSArray *names = @[@"Ada", @"Lin"];\nNSDictionary *user = @{@"name": @"Ada"};', '很像 TypeScript 的 string、array、object 字面量，但这里创建的是 Foundation 对象。'),
          lesson('lesson-foundation-boxing', '把标量装箱为对象', '@(...) 会把 int、BOOL 等标量装箱成 NSNumber，才能放进 Foundation 集合。', 'NSNumber *age = @(42);\nNSArray<NSNumber *> *ages = @[@(20), @(42)];', '类似把 number 值放入对象集合，但 Objective-C 要区分 C 标量与对象指针。'),
          lesson('lesson-foundation-mutability', '可变与不可变集合', 'NSArray 创建后不可增删；NSMutableArray 提供 addObject: 等变更方法。字典通过 objectForKey: 或下标按键查值。', 'NSMutableArray<NSString *> *names = [NSMutableArray array];\n[names addObject:@"Ada"];\nNSString *name = dictionary[@"name"];', '可类比 readonly array 与可变 Array，但 Objective-C 用不同类表达可变性。'),
          question('q-foundation-1', 'single', 'foundation-collections', '哪个表达式创建了 NSArray 字面量？', {
            options: [option('array', '@[@"Ada", @"Lin"]', '正确：@[...] 创建 NSArray。'), option('dictionary', '@{@"name": @"Ada"}', '这是 NSDictionary 字面量。'), option('c-array', '{@"Ada", @"Lin"}', '这不是 Objective-C 对象集合字面量。')], answer: 'array', hint: '数组对象字面量以 @ 紧跟方括号。', explanation: explain('@[...] 创建不可变 NSArray 对象。', '外观像 TypeScript 数组字面量，但生成的是 Foundation 集合。'),
          }),
          question('q-foundation-2', 'match', 'foundation-collections', '把值类型与 Foundation 字面量匹配起来。', {
            items: [item('array', 'NSArray', '对象数组使用 @[...]。'), item('number', 'NSNumber', '标量可用 @(...) 装箱。'), item('string', 'NSString', '字符串字面量以 @ 开头。')], choices: [option('at-array', '@[@"A"]', '这是 NSArray 字面量。'), option('boxed', '@(42)', '这是 NSNumber 装箱表达式。'), option('at-string', '@"Ada"', '这是 NSString 字面量。')], answer: ['array:at-array', 'number:boxed', 'string:at-string'], hint: '辨认 @ 后面分别跟方括号、括号和引号。', explanation: explain('@[...]、@(...)、@"..." 分别创建数组、装箱数字和字符串对象。', '都类似字面量，但 Objective-C 的 @ 明确要求 Foundation 对象。'),
          }),
          question('q-foundation-3', 'multiple', 'foundation-collections', '关于 NSArray 与 NSMutableArray，哪些说法正确？', {
            options: [option('immutable', 'NSArray 创建后不能增删元素', '正确：NSArray 是不可变集合。'), option('mutable', 'NSMutableArray 可用 addObject: 添加对象', '正确：可变子类提供修改 API。'), option('scalar', '可以直接 addObject: 一个 int', 'addObject: 需要对象；int 应先装箱为 NSNumber。'), option('same-class', '二者只是变量是否用 const 的区别', '它们是不同的 Foundation 类，不只是变量限定符。')], answer: ['immutable', 'mutable'], hint: 'Objective-C 通过类本身区分集合可变性。', explanation: explain('NSArray 不提供结构修改方法，NSMutableArray 提供 addObject: 等方法且元素必须是对象。', '近似 readonly array 与 Array，但不是仅靠 TypeScript 类型修饰。'),
          }),
          question('q-foundation-4', 'completion', 'foundation-collections', '补全按 name 键读取字典值的表达式。', {
            options: [option('lookup', 'dictionary[@"name"]', '正确：对象下标会按键查找值。'), option('property', 'dictionary.name', 'NSDictionary 不会把任意键自动变成声明过的属性。'), option('index', 'dictionary[0]', '字典按键查找，不按数组位置查找。')], answer: 'lookup', hint: '字典下标中放的是对象键。', explanation: explain('dictionary[@"name"] 等价于按对象键查询，缺少键时返回 nil。', '外观近似 TypeScript Record 的方括号访问。'),
          }),
        ],
      },
      {
        id: 'dynamic-types-and-null', number: 4, title: '动态类型与空值', shortTitle: '类型与空值', minutes: 22, topics: ['dynamic-types-and-null'],
        cards: [
          lesson('lesson-null-id', 'id 是动态对象引用', 'id 能引用任意 Objective-C 对象，消息能否响应主要在运行时确定；它仍然只表示对象语义。', 'id value = @"Ada";\nif ([value isKindOfClass:[NSString class]]) {\n  NSLog(@"%@", value);\n}', 'id 不等同于 TypeScript 的 any：any 可绕过几乎所有静态检查并承载原始值，而 id 是 Objective-C 对象引用。', '警告：动态不等于无边界，发送消息前仍应确认对象能力。'),
          lesson('lesson-null-generics', '轻量泛型与空值契约', 'NSArray<User *> * 让工具知道元素类型。_Nullable（或 nullable）是编译期 API 契约，表示对象引用可能为 nil；它不是运行时包装器，也不会执行运行时检查。NS_ASSUME_NONNULL_BEGIN 让范围内未标注的对象引用默认按 nonnull 检查。', 'NS_ASSUME_NONNULL_BEGIN\n@interface UserDirectory : NSObject\n- (nullable User *)userNamed:(NSString *)name;\n@property (nonatomic, copy) NSArray<User *> *users;\n@end\nNS_ASSUME_NONNULL_END', '可类比 TypeScript 的 User[] 与 T | null，但两套类型系统不完全相同：Objective-C 的 nullable 是编译期提示，不会改变运行时值。'),
          lesson('lesson-null-nil', 'nil 与 NSNull 分工', 'nil 表示没有对象引用，向 nil 发消息通常得到零值；集合不能存 nil，需要 NSNull 对象占位。', 'User *user = nil;\nNSArray *values = @[[NSNull null]];\nif (values.firstObject == [NSNull null]) { /* 缺失值 */ }', '可粗略类比 undefined/null 与显式占位对象，但 Objective-C 集合用 NSNull 才能保存“空槽位”。'),
          question('q-null-1', 'single', 'dynamic-types-and-null', '关于 id，哪项描述正确？', {
            options: [option('object', '它可引用任意 Objective-C 对象', '正确：id 是动态对象引用类型。'), option('any', '它与 TypeScript any 完全相同', '不相同：id 保留 Objective-C 对象语义，不能直接代表任意 C 标量。'), option('class', '它只能引用 NSString', 'id 不限定为某一个具体对象类。')], answer: 'object', hint: '关键是“对象”，而不是所有可能的机器值。', explanation: explain('id 可保存任意对象指针，编译器减少静态类型约束，消息能力由运行时对象决定。', '它只在“动态”这一点像 any；id 不等同于 TypeScript any。'),
          }),
          question('q-null-2', 'multiple', 'dynamic-types-and-null', '关于 NSArray<User *> *users，哪些说法正确？', {
            options: [option('diagnostics', '编译器可据此检查常见元素类型错误', '正确：轻量泛型提供编译期诊断。'), option('completion', '编辑器可更准确提示取出元素的方法', '正确：工具能推断元素为 User *。'), option('runtime-class', '运行时会生成 NSArray<User> 新类', '不会；运行时仍是 NSArray 类对象。'), option('scalar', '它允许直接存储 int', 'Foundation 集合存对象，int 要先装箱。')], answer: ['completion', 'diagnostics'], hint: '轻量泛型重点改善编译器和编辑器，而不是创造运行时模板类。', explanation: explain('轻量泛型标注集合元素对象类型，改善警告、赋值检查与补全，不改变 NSArray 的运行时类。', '使用体验接近 User[]，但不像 TypeScript 泛型那样参与完整的结构类型系统。'),
          }),
          question('q-null-3', 'match', 'dynamic-types-and-null', '把空值机制与用途匹配起来。', {
            items: [item('nil', 'nil', '表示没有对象引用；API 可用 nullable 或 _Nullable 在编译期标注这种可能性。'), item('nsnull', '[NSNull null]', '表示可放入集合的占位对象。')], choices: [option('no-reference', '对象变量当前不指向对象', '这是 nil 的用途。'), option('collection-placeholder', '数组中保留一个明确的空占位', '这是 NSNull 对象的用途。')], answer: ['nil:no-reference', 'nsnull:collection-placeholder'], hint: '集合元素必须是对象。', explanation: explain('nil 是空对象指针，不能作为集合元素；NSNull 是可被集合保存的真实单例对象。', '可把 NSNull 看成显式 sentinel，而不是把 JavaScript null/undefined 原样搬过来。'),
          }),
          question('q-null-4', 'spot', 'dynamic-types-and-null', '处理 id value 前，哪一行能检查它是否是 NSString 或其子类？', {
            options: [option('kind', '[value isKindOfClass:[NSString class]]', '正确：它接受目标类并包含子类。'), option('equal', '[value isEqual:@"NSString"]', '这是与一个字符串对象比较，不是检查类。'), option('typeof', 'typeof value === "string"', '这是 JavaScript/TypeScript 表达式，不是 Objective-C 消息。')], answer: 'kind', hint: '寻找发给对象的运行时类判断消息。', explanation: explain('isKindOfClass: 在运行时判断接收者是否为指定类或其子类的实例。', '用途近似 instanceof 或类型守卫，但通过 Objective-C 消息完成。'),
          }),
        ],
      },
      {
        id: 'blocks', number: 5, title: 'Block 与回调', shortTitle: 'Block', minutes: 20, topics: ['blocks'],
        cards: [
          lesson('lesson-block-type', '声明 Block 类型', 'Block 是可调用对象。变量名写在 ^ 后的括号中，随后写参数列表。typedef 能给签名命名。', 'typedef void (^UserHandler)(User *user);\nUserHandler handler = ^(User *user) {\n  NSLog(@"%@", user.name);\n};', '接近 TypeScript 的 type UserHandler = (user: User) => void。'),
          lesson('lesson-block-call', '保存、传递与调用', 'Block 变量像函数一样用圆括号调用，也可作为方法参数传入，让接收者在合适时机执行。', '- (void)loadUser:(void (^)(User *user))completion;\n\n[self loadUser:^(User *user) {\n  NSLog(@"%@", user.name);\n}];', '类似把箭头函数作为参数传递；区别是声明位置同时编码返回值和参数对象类型。'),
          lesson('lesson-block-capture', '捕获外部变量', 'Block 会捕获词法作用域中的自动变量；默认不能在 Block 内给捕获的局部变量重新赋值，__block 可允许修改。', '__block NSInteger count = 0;\nvoid (^increment)(void) = ^{\n  count += 1;\n};', '像 JavaScript 闭包捕获外层变量，但 Objective-C 对局部变量重新赋值要显式使用 __block。'),
          question('q-block-1', 'completion', 'blocks', '哪个声明表示“接收 User *、不返回值”的 Block 变量 handler？', {
            options: [option('block', 'void (^handler)(User *user)', '正确：^handler 位于括号内，后面是参数列表。'), option('pointer', 'void (*handler)(User *user)', '* 声明的是 C 函数指针，不是 Block。'), option('method', '- (void)handler:(User *)user', '这是 Objective-C 实例方法声明。')], answer: 'block', hint: 'Block 变量的标志是 ^。', explanation: explain('void (^handler)(User *user) 把 handler 声明为接收 User * 且返回 void 的 Block。', '等价意图近似 (user: User) => void 类型的变量。'),
          }),
          question('q-block-2', 'single', 'blocks', '已知 void (^done)(User *)，应如何调用它？', {
            options: [option('invoke', 'done(user);', '正确：Block 变量使用函数调用语法。'), option('message', '[done user];', 'Block 调用不用消息方括号。'), option('class', '[User done];', '这会尝试向 User 类发送不存在的类消息。')], answer: 'invoke', hint: '保存后，Block 的调用外观与函数相同。', explanation: explain('非 nil Block 变量用 done(user) 调用，并按声明传入参数。', '这与调用 TypeScript 函数值 done(user) 很接近。'),
          }),
          question('q-block-3', 'sequence', 'blocks', '按一次完成回调的完整过程排列。', {
            items: [item('declare', '声明 completion 参数的 Block 签名', '先约定可调用形状。'), item('pass', '调用方传入 Block', '再提供具体后续行为。'), item('invoke', '被调用方完成工作后执行 completion(user)', '结果就绪后触发。'), item('handle', 'Block 方法体消费 user', '最后由调用方逻辑处理结果。')], initialOrder: ['pass', 'declare', 'handle', 'invoke'], answer: ['declare', 'pass', 'invoke', 'handle'], hint: '先约定和传入函数值，结果就绪后才调用。', explanation: explain('方法先声明 Block 参数，调用方提供实现，被调用方在工作完成时调用它，随后 Block 方法体处理参数。', '流程类似 Promise 之前常见的回调函数传递与执行。'),
          }),
          question('q-block-4', 'multiple', 'blocks', '关于捕获的局部变量，哪些说法正确？', {
            options: [option('read', 'Block 可以读取外层自动变量', '正确：Block 会捕获词法作用域变量。'), option('block-write', '使用 __block 后可在 Block 内修改该局部变量', '正确：__block 允许重新赋值。'), option('plain-write', '不加 __block 也总能给捕获局部变量重新赋值', '默认捕获的自动局部变量在 Block 内不可重新赋值。'), option('global-only', 'Block 只能使用全局变量', 'Block 可以捕获局部词法环境。')], answer: ['block-write', 'read'], hint: '区分“读取捕获值”和“重新赋值”。', explanation: explain('Block 能读取捕获的自动变量；若要在其内部修改局部变量绑定，需要 __block。', '像闭包捕获，但比 TypeScript/JavaScript 的 let 重新赋值多一个显式标记。'),
          }),
        ],
      },
      {
        id: 'protocols-and-delegates', number: 6, title: 'Protocol 与 Delegate', shortTitle: '委托', minutes: 22, topics: ['protocols-and-delegates'],
        cards: [
          lesson('lesson-delegate-protocol', 'Protocol 声明能力契约', '@protocol 声明一组方法；@required 与 @optional 可区分必须和可选能力。', '@protocol UserDirectoryDelegate <NSObject>\n@optional\n- (void)directoryDidAddUser:(User *)user;\n@end', '接近 TypeScript interface：描述遵循者应提供的方法，但由 Objective-C 运行时消息机制调用。'),
          lesson('lesson-delegate-conformance', '对象声明遵循并成为委托', '类在尖括号中声明遵循 Protocol；另一个对象的 delegate 属性保存这个协作者。', '@interface UserListController : NSObject <UserDirectoryDelegate>\n@end\n\n@interface UserDirectory : NSObject\n@property (nonatomic, weak) id<UserDirectoryDelegate> delegate;\n@end', '类似 class implements Interface，再把该实例注入协作者字段。'),
          lesson('lesson-delegate-relationship', 'Delegate 是对象之间的关系', '一个对象持有弱 delegate 引用，并在多个生命周期时点向该对象发送 Protocol 消息。Delegate 是对象关系，不只是一个回调函数。', 'if ([self.delegate respondsToSelector:@selector(directoryDidAddUser:)]) {\n  [self.delegate directoryDidAddUser:user];\n}', '它更像持有一个实现接口的 listener 对象，而不是只传入一次的 TypeScript callback。', 'weak 常用于避免目录与控制器互相强持有。'),
          question('q-delegate-1', 'completion', 'protocols-and-delegates', '哪个片段正确声明 UserDirectoryDelegate 协议？', {
            options: [option('protocol', '@protocol UserDirectoryDelegate <NSObject>\n@optional\n- (void)directoryDidAddUser:(User *)user;\n@end', '正确：@protocol 声明协议，@optional 标记后续通知方法为可选。'), option('interface', '@interface UserDirectoryDelegate : NSObject\n@end', '这声明的是类，不是 Protocol。'), option('type', 'type UserDirectoryDelegate = {}', '这是 TypeScript 类型别名语法。')], answer: 'protocol', hint: '协议有自己的 @ 关键字；可选方法前还要有 @optional。', explanation: explain('@protocol Name ... @end 建立方法契约；@optional 使后续 directoryDidAddUser: 不要求每个遵循者都实现。', '用途近似带可选成员的 interface，但遵循关系由 Objective-C 声明和消息分派使用。'),
          }),
          question('q-delegate-2', 'multiple', 'protocols-and-delegates', '关于协议遵循与可选方法，哪些写法正确？', {
            options: [option('conformance', '@interface Controller () <UserDirectoryDelegate>', '正确：尖括号声明类遵循该协议。'), option('responds', '[delegate respondsToSelector:@selector(directoryDidAddUser:)]', '正确：调用可选方法前可检查对象是否响应。'), option('inherit-class', '@interface Controller : UserDirectoryDelegate', '协议不是可作为父类继承的类。'), option('call-blind', '可选方法无需检查就一定存在', '@optional 明确允许遵循者不实现，盲调可能导致无法识别选择子。')], answer: ['conformance', 'responds'], hint: '一个是声明遵循，一个是调用前检查能力。', explanation: explain('类用 <Protocol> 声明遵循；对 @optional 方法通常先用 respondsToSelector: 检查再发送消息。', '近似 implements 加可选接口成员的运行时存在性检查。'),
          }),
          question('q-delegate-3', 'single', 'protocols-and-delegates', '在常见一对一委托关系中，delegate 属性为何通常使用 weak？', {
            options: [option('avoid-cycle', '避免两个协作对象形成强引用环', '正确：拥有者通常不应通过 delegate 反向拥有协作者。'), option('faster', '让方法调用自动变快', 'weak 的目的不是优化消息分派速度。'), option('optional', '让所有协议方法自动变成可选', '方法是否可选由 @optional 决定，与属性所有权无关。')], answer: 'avoid-cycle', hint: '考虑 directory 拥有控制器、控制器又拥有 directory 时会发生什么。', explanation: explain('weak delegate 不增加引用计数且目标释放后自动变 nil，常用于打破双方强持有环。', '像非拥有型 collaborator 引用；TypeScript GC 没有同样的 ARC 引用计数规则。'),
          }),
          question('q-delegate-4', 'sequence', 'protocols-and-delegates', '按目录新增用户并通知委托的顺序排列。', {
            items: [item('assign', '把 controller 赋给 directory.delegate', '先建立两个对象之间的委托关系。'), item('add', 'directory 把 user 加入存储', '先完成自身状态变化。'), item('check', '检查 delegate 是否响应通知选择子', '可选消息发送前确认能力。'), item('notify', '向 delegate 发送 directoryDidAddUser: 消息', '最后通知协作者。')], initialOrder: ['add', 'assign', 'notify', 'check'], answer: ['assign', 'add', 'check', 'notify'], hint: '先建立关系，完成业务状态，再检查并通知。', explanation: explain('委托对象先被设置；目录更新自身状态后检查可选能力，再向同一个 delegate 对象发送协议消息。', '类似注入 listener 对象后，在状态更新完成时调用其接口方法，不只是一次性 callback。'),
          }),
        ],
      },
      {
        id: 'ownership-and-categories', number: 7, title: '所有权与 Category', shortTitle: '内存与扩展', minutes: 24, topics: ['ownership-and-categories'],
        cards: [
          lesson('lesson-memory-properties', 'strong、weak 与 copy', 'ARC 下 strong 表示拥有对象，weak 不拥有且目标释放后清零，copy 保存一份复制结果。NSString 和 Block 属性常用 copy。', '@property (nonatomic, strong) NSMutableArray<User *> *users;\n@property (nonatomic, weak) id<UserDirectoryDelegate> delegate;\n@property (nonatomic, copy) NSString *name;', '可把它们看作所有权契约；TypeScript 引用由垃圾回收器管理，没有一一对应的修饰符。'),
          lesson('lesson-memory-cycle', '识别强引用环', '若 A strong 持有 B，B 又 strong 持有 A，ARC 无法把任一方引用计数降到零。通常让反向关系为 weak。', '@interface UserDirectory : NSObject\n@property (nonatomic, weak) UserListController *controller;\n@end', '概念上像对象互相引用，但 JavaScript 的追踪式 GC 能收集不可达环；ARC 要显式打破强环。'),
          lesson('lesson-memory-category', 'Category 增加方法', 'Category 能在不继承原类的情况下组织并添加方法，但不能直接增加实例变量；这里也不进入 Runtime 关联对象。', '@interface User (Display)\n- (NSString *)displayLabel;\n@end\n\n@implementation User (Display)\n- (NSString *)displayLabel { return self.name; }\n@end', 'Category 不等同于 TypeScript decorator：它把方法编译进现有类的方法集合，不是包装类声明的装饰器函数。', '边界：本课程只讨论加方法，不展开 Runtime。'),
          question('q-memory-1', 'match', 'ownership-and-categories', '把属性修饰符与核心语义匹配起来。', {
            items: [item('copy', 'copy', '保存赋值对象的复制结果。'), item('strong', 'strong', '建立拥有关系。'), item('weak', 'weak', '建立不拥有且自动清零的引用。')], choices: [option('duplicate', '保存复制结果，常用于 NSString/Block', '这是 copy 的核心语义。'), option('own', '拥有对象并维持其生命周期', '这是 strong 的核心语义。'), option('non-owning', '不拥有对象，目标释放后变 nil', '这是 weak 的核心语义。')], answer: ['copy:duplicate', 'strong:own', 'weak:non-owning'], hint: '分别考虑“拥有”“不拥有”“复制”。', explanation: explain('strong 增加拥有关系，weak 不拥有并自动清零，copy 通过复制稳定保存值。', '这些是 ARC 所有权语义；TypeScript 引用没有直接对应的三个属性标记。'),
          }),
          question('q-memory-2', 'multiple', 'ownership-and-categories', 'A 与 B 互相引用时，哪些做法有助于避免 ARC 强引用环？', {
            options: [option('reverse-weak', '把不负责拥有对方的反向引用设为 weak', '正确：让环上至少一条边不拥有目标。'), option('block-capture', '长期保存的 Block 捕获 self 时检查是否需要 weak self', '正确：对象强持有 Block 且 Block 强捕获对象也可能成环。'), option('both-strong', '双方都改成 strong', '双方强持有正是常见引用环来源。'), option('rename', '只修改属性名称', '命名不会改变 ARC 所有权。')], answer: ['block-capture', 'reverse-weak'], hint: '要让环上至少一条拥有边消失。', explanation: explain('ARC 只按强引用计数释放对象；把反向引用设为 weak，或避免被持有 Block 强捕获拥有者，可打破环。', '与 TypeScript 的追踪式 GC 不同，ARC 不会自动识别不可达强环。'),
          }),
          question('q-memory-3', 'single', 'ownership-and-categories', '本课程范围内，Category 可以直接做什么？', {
            options: [option('method', '为现有类增加一个实例方法', '正确：Category 的常见用途是组织或增加方法。'), option('ivar', '为现有类直接增加实例变量', 'Category 不能直接扩展实例变量布局。'), option('subclass', '自动创建并替换所有原类实例为子类', 'Category 不是继承，也不会替换对象类。')], answer: 'method', hint: '关注方法集合，不改变实例存储布局。', explanation: explain('Category 能为已存在的类实现额外方法，但不能直接增加实例变量。', '它不是 TypeScript decorator，也不是 subclass；更像把一组扩展方法并入类。'),
          }),
          question('q-memory-4', 'spot', 'ownership-and-categories', '哪段声明最适合 User 的展示辅助 Category？', {
            options: [option('category', '@interface User (Display)\n- (NSString *)displayLabel;\n@end', '正确：括号中的 Display 是 Category 名。'), option('protocol', '@protocol User (Display)\n@end', '@protocol 不使用 Category 的类名加括号语法。'), option('decorator', '@Display\nclass User {}', '这是装饰器风格，不是 Objective-C Category。')], answer: 'category', hint: 'Category 语法是 类名 (分类名)。', explanation: explain('@interface User (Display) 声明 User 的命名 Category，并在对应 @implementation 中实现方法。', '不要把它理解为 TypeScript decorator；它不会以函数包装类声明。'),
          }),
        ],
      },
      {
        id: 'user-directory-challenge', number: 8, title: 'UserDirectory 综合挑战', shortTitle: '综合挑战', minutes: 28, topics: teachingTopics,
        cards: [
          lesson('lesson-capstone-brief', '把七个主题串成一个目录', '挑战目标是声明 User 与 UserDirectory，用可变集合保存用户、用 Block 筛选，并在新增后通过弱 Delegate 通知界面对象。', '@interface UserDirectory : NSObject\n@property (nonatomic, weak) id<UserDirectoryDelegate> delegate;\n- (void)addUser:(User *)user;\n- (NSArray<User *> *)usersMatching:(BOOL (^)(User *user))predicate;\n@end', '可类比一个带类型模型、数组存储、谓词函数和 listener 接口的 TypeScript service。'),
          question('q-capstone-1', 'single', 'files-and-class-shape', '哪份 User 公开声明最符合挑战需要？', {
            options: [option('declaration', '@interface User : NSObject\n@property (nonatomic, copy) NSString *name;\n@end', '正确：它声明 NSObject 子类和稳定保存的字符串属性。'), option('implementation-only', '@implementation User\n@end', '只有空实现，没有向调用方声明 name 属性。'), option('ts-class', 'class User { name: string }', '这是 TypeScript，不会形成 Objective-C 类声明。')], answer: 'declaration', hint: '公开形状应包含父类、属性并放在 @interface 中。', explanation: explain('User 应在 @interface 中继承 NSObject 并声明 copy NSString *name，随后由 @implementation 提供行为。', '形状类似 TypeScript class 声明，但原生公开契约与实现可分文件。'),
          }),
          question('q-capstone-2', 'multiple', 'foundation-collections', 'UserDirectory 要按顺序保存多个 User，哪些选择正确？', {
            options: [option('typed-mutable', '使用 NSMutableArray<User *> *users', '正确：它既表达元素类型又允许新增。'), option('add-object', '用 [users addObject:user] 新增', '正确：可变数组通过 addObject: 修改内容。'), option('immutable-add', '对 NSArray 直接调用 addObject:', 'NSArray 不提供结构修改方法。'), option('raw-struct', '把 User * 直接当作 C struct 数组元素', '这里需要 Foundation 对象集合及其内存管理。')], answer: ['add-object', 'typed-mutable'], hint: '既要对象元素类型提示，也要可变集合 API。', explanation: explain('NSMutableArray<User *> 保存有序 User 对象，并通过 addObject: 修改集合。', '用途类似 Array<User> 和 push，但 Objective-C 用对象消息与轻量泛型。'),
          }),
          question('q-capstone-3', 'completion', 'blocks', '哪个表达式最适合作为“保留名字以 A 开头的用户”的谓词 Block？', {
            options: [option('predicate', '^BOOL(User *user) { return [user.name hasPrefix:@"A"]; }', '正确：Block 接收 User * 并返回 BOOL。'), option('no-return', '^void(User *user) { [user.name hasPrefix:@"A"]; }', '返回类型是 void，不能把判断结果交给筛选逻辑。'), option('wrong-input', '^BOOL(NSInteger index) { return index > 0; }', '它检查索引，不符合 User 谓词签名。')], answer: 'predicate', hint: '筛选谓词要接收 User * 并返回 BOOL。', explanation: explain('筛选 Block 的签名是 BOOL (^)(User *)，每个 User 的返回值决定是否保留。', '近似 TypeScript users.filter((user) => user.name.startsWith("A")) 的谓词。'),
          }),
          question('q-capstone-4', 'sequence', 'protocols-and-delegates', '新增用户后，通过 Delegate 通知界面的顺序是什么？', {
            items: [item('store', '先把 user 加入 users', '状态变化应先完成。'), item('responds', '检查 delegate 是否响应 directoryDidAddUser:', '可选协议方法调用前检查。'), item('send', '向 delegate 发送 directoryDidAddUser:user', '把已发生的变化通知协作者。'), item('render', '界面对象收到消息后刷新展示', '通知接收者完成自己的响应。')], initialOrder: ['responds', 'store', 'render', 'send'], answer: ['store', 'responds', 'send', 'render'], hint: '先改变模型，再检查、通知，最后由接收者响应。', explanation: explain('目录先保存用户，再确认委托能力并向 delegate 对象发送协议消息，接收者随后刷新。', '像 service 更新数组后调用 listener 接口；Delegate 是对象关系，不只是一个回调。'),
          }),
          question('q-capstone-5', 'spot', 'ownership-and-categories', 'directory 由 controller 强持有时，哪条 delegate 声明最能避免二者形成强引用环？', {
            options: [option('weak', '@property (nonatomic, weak) id<UserDirectoryDelegate> delegate;', '正确：目录不反向拥有控制器。'), option('strong', '@property (nonatomic, strong) id<UserDirectoryDelegate> delegate;', '若控制器已强持有目录，这可能闭合强引用环。'), option('copy', '@property (nonatomic, copy) id<UserDirectoryDelegate> delegate;', 'delegate 不是通过复制表达协作关系的值。')], answer: 'weak', hint: '反向协作引用通常不负责拥有控制器。', explanation: explain('weak delegate 不拥有 controller，controller 释放后属性自动清零，从而打破 controller → directory → controller 的强环。', 'TypeScript GC 会追踪可达性；ARC 需要显式标注非拥有边。'),
          }),
          question('q-capstone-6', 'sequence', 'objects-methods-properties', '从创建目录到界面收到筛选结果，排列完整流程。', {
            items: [item('create', '用 alloc/init 创建 UserDirectory', '先得到已初始化的服务对象。'), item('delegate', '设置弱 delegate 关系', '建立后续通知目标。'), item('add', '发送 addUser: 消息保存用户', '通过实例消息修改目录状态。'), item('notify', '目录检查并向 delegate 发送 directoryDidAddUser:user', '新增完成后立即把这个 User 通知给协作者。'), item('filter', 'delegate 收到 user 后调用 usersMatching: 并传入谓词 Block', '筛选由通知接收者在新增通知之后发起。'), item('consume', '界面读取筛选结果并展示名称', '最后消费 Foundation 集合中的 User。')], initialOrder: ['delegate', 'create', 'add', 'filter', 'notify', 'consume'], answer: ['create', 'delegate', 'add', 'notify', 'filter', 'consume'], hint: '对象先初始化并建立关系；保存后立即通知，再由 delegate 发起筛选并展示。', explanation: explain('alloc/init 创建目录并建立弱委托关系；addUser: 先保存用户，再用 directoryDidAddUser: 把新增的 User 通知 delegate，delegate 随后调用 usersMatching: 传入谓词 Block，最后消费筛选结果。', '整体类似 service push 数据后把新增项通知 listener，再由 listener 调用 filter 查询并更新 UI；但 Delegate 仍是 Objective-C 对象关系。'),
          }),
        ],
      },
    ],
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
