declare module "react-native-gesture-handler" {
  import * as React from "react";
  import type { StyleProp, ViewStyle } from "react-native";

  export type GestureHandlerEvent = {
    nativeEvent: {
      x: number;
      y: number;
      absoluteX: number;
      absoluteY: number;
      state: number;
    };
  };

  export const State: {
    UNDETERMINED: 0;
    BEGAN: 1;
    CANCELLED: 2;
    END: 3;
    FAILED: 4;
    ACTIVE: 5;
  };

  export type PanGestureHandlerProps = {
    onGestureEvent?: (event: GestureHandlerEvent) => void;
    onHandlerStateChange?: (event: GestureHandlerEvent) => void;
    minPointers?: number;
    maxPointers?: number;
    hitSlop?:
      number | { top: number; left: number; bottom: number; right: number };
    children?: React.ReactNode;
    style?: StyleProp<ViewStyle>;
  };

  export class PanGestureHandler extends React.Component<PanGestureHandlerProps> {}
  export class TapGestureHandler extends React.Component<{
    onGestureEvent?: (event: GestureHandlerEvent) => void;
    onHandlerStateChange?: (event: GestureHandlerEvent) => void;
    children?: React.ReactNode;
  }> {}
  export class BaseButton extends React.Component<{
    children?: React.ReactNode;
  }> {}
  export class RectButton extends React.Component<{
    children?: React.ReactNode;
  }> {}
}
