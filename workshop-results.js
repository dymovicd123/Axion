const Graph = require('./public/assets/graph-workshop-model');
const Algebra = require('./public/assets/algebra-workshop-model');
function validate(input) {
    if (!input || !['graph', 'algebra'].includes(input.kind))
        throw Error('Unknown workshop.');
    const task = (input.kind === 'graph' ? Graph : Algebra).tasks.find(t => t.id === input.id);
    if (!task)
        throw Error('Unknown workshop task.');
    const result = input.kind === 'graph' ? Graph.check(task.id, input) : Algebra.check(task.equation, input.actions);
    return { kind: input.kind, id: task.id, ...result };
}
module.exports = { validate };
