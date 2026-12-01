import repositories from '../repositories/index.js';

const createCrudService = (repository) => ({
  create: (data) => repository.create(data),
  findAll: (where) => repository.findAll(where),
  findById: (id) => repository.findById(id),
  update: (id, data) => repository.update(id, data),
  remove: (id) => repository.remove(id),
});

const entityServices = Object.fromEntries(
  Object.entries(repositories).map(([name, repository]) => [name, createCrudService(repository)])
);

export default entityServices;
