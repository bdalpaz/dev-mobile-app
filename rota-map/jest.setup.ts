/**
 * Preparação comum a todos os testes.
 *
 * Os ícones de `@expo/vector-icons` são trocados por uma `View` simples com
 * `testID="icone-<nome>"`. Dois motivos:
 * - o pacote real carrega `expo-font`, que importa `expo-asset`, e o
 *   `expo-asset` só está instalado dentro de `node_modules/expo/node_modules`,
 *   onde o Jest não o encontra a partir do `expo-font`;
 * - assim os testes conseguem conferir qual ícone cada componente mostra (o
 *   ícone faz parte da regra de não depender só da cor, WCAG 1.4.1).
 */
jest.mock('@expo/vector-icons', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');

  function criarConjunto(nomeConjunto: string) {
    function Icone({ name }: { name: string }) {
      return createElement(View, { testID: `icone-${name}` });
    }
    Icone.displayName = nomeConjunto;
    Icone.glyphMap = {};
    return Icone;
  }

  return {
    Feather: criarConjunto('Feather'),
    AntDesign: criarConjunto('AntDesign'),
  };
});
