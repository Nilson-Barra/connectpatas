const { DataTypes, Model } = require('sequelize');

// Link de troca de senha. Guarda só o hash do código (ver a migration).
module.exports = (sequelize) => {
  class TokenSenha extends Model {}

  TokenSenha.init(
    {
      idUsuario: { type: DataTypes.INTEGER, allowNull: false },
      tokenHash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
      expiraEm: { type: DataTypes.DATE, allowNull: false },
      usadoEm: { type: DataTypes.DATE, allowNull: true },
    },
    { sequelize, modelName: 'TokenSenha', tableName: 'token_senha' }
  );

  TokenSenha.associate = (m) => {
    TokenSenha.belongsTo(m.Usuario, { foreignKey: 'idUsuario', as: 'usuario' });
  };

  return TokenSenha;
};
