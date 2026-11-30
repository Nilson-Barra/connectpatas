'use strict';

/**
 * Recuperar senha pelo e-mail.
 *
 * Cada pedido de "esqueci minha senha" gera um código aleatório que vai no
 * link do e-mail. No banco fica só o hash SHA-256 do código, nunca o código:
 * quem ler o banco não consegue montar um link que funcione.
 *
 * O link vale por 1 hora e uma vez só (usado_em preenchido = gasto).
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('token_senha', {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      id_usuario: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'usuario', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      token_hash: { type: Sequelize.STRING(64), allowNull: false, unique: true },
      expira_em: { type: Sequelize.DATE, allowNull: false },
      usado_em: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addIndex('token_senha', ['id_usuario']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('token_senha');
  },
};
