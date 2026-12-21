# ZK Theme Template
[ZK](https://github.com/zkoss/zk) is a highly productive open source Java framework for building amazing enterprise web and mobile applications. The **ZK Theme Template** provides a base theme that developers can extend to create custom ZK themes. It comes with continuous/incremental compile and live-reload features to minimize the turn-around time when developing a theme. 

If you just want to adjust the look of specific components rather than all of them, please read [ZK Style Customization Guide](https://www.zkoss.org/wiki/ZK_Style_Customization_Guide).

We assume you're already familiar with [Less](http://lesscss.org/).

Please note that with the introduction of [CSS Variables](https://docs.zkoss.org/zk_style_customization_guide/css_variables), you may not need to create a custom theme for simple customizations. If still adopting this approach of creating a theme jar, you need to be aware that CSS variables will not take effect if you override the corresponding LESS variables.
For example, overriding @colorPrimary will cause the CSS variable --zk-color-primary to be overridden as well.
The same applies when specifying @themePalette, as it overrides the theme-related variables defined in the theme file.

# Build Steps
## Building prerequisites

[Require Node.js](https://nodejs.org/en/download/) \>= 10.16

Check version with `node -v`

## Fork
fork this repository to another git repository, so this will make it easier to merge bug fixes from the original repository and migrate to the new version in the future.

## Initialize a custom theme
* initialize the project with a theme name. 

`./init.sh`

* install [zkless-engine](https://github.com/zkoss/zkless-engine).
The LESS processor customized for ZK.

`npm install`
  

## build jar file
`mvn clean package`

It will compile `.less` files and package the source into jar. The jar file will be at `target/___THEME_NAME___.jar`

# How to Customize a Theme
This project contains the default theme (`iceblue`) .less files. 
The suggested steps:
1. Switch to a theme as a base theme
2. Add a new `.less` file to override the existing variables.

## switch to compact profile (since 9.5.0)
1. Open [`src/main/resources/web/zul/less/_zkvariables.less`](src/main/resources/web/zul/less/_zkvariables.less)
2. Modify `@themeProfile` to `compact`.
``` less
@themeProfile:                 "compact";
@themePalette:                 "iceblue";
```
3. now the theme uses the compact profile.

## Start from a Theme Pack theme

From ZK 11 the Theme Pack themes are part of ZK EE (zkmax); there is no separate Theme Pack download. Select one with the library property `org.zkoss.theme.preferred`, for example `amber`. It needs the `org.zkoss.theme:iceblue` jar of the same ZK version on the class path, or `iceblue_c` for a compact variant such as `amber_c`. Each of them is IceBlue plus one stylesheet, `web/zkmax/css/themepack/<name>.css.dsp` in the zkmax jar. To start a custom theme from one, set the `--zk-*` CSS variables of that stylesheet in your own theme. Some stylesheets hold a few rules after the variables; take them over too: the dark themes (such as `amber`) use the dark loading and slider images, which this template sets with `@loadingAnimationDefer`, `@loadingAnimationLoad` and `@sliderTicks`, and the WCAG themes add focus rings and stop the animated images.

## Add New .less
We suggest you customize a theme by overriding existing variables instead of modifying the variable value directly. So that you can easily merge the future changes from the original repository and easily differentiate the customized style and default styles. The steps are:
1. create a new `.less` file and add those variables you want to override.
2. import the new `.less` file in `_header.less` at the bottom to override the previous one like:
```less
@import "_zkvariables.less"; // variables needed for ZK
@import "_zkmixins.less";

@import "_mytheme.less" // your new theme variables
```


## preview custom theme
* compile run preview app
`mvn test exec:java@preview-app`
* open a simple preview page in a browser: http://localhost:8080
* add your own pages containing the components to preview under `/preview/web`


## continuous compile/watch less files
in a separate console:

`npm run zklessc-dev`


# How to use `___THEME_NAME___.jar`:

1. Put `___THEME_NAME___.jar` in `WEB-INF/lib`, then `___THEME_NAME___.jar`
    will become your default theme if there is no other theme.

2. Now you can also dynamically switch between different themes by
    cookie or library property
  -  Use library-property
     ```
        <!-- in WEB-INF/zk.xml -->
        <library-property> 
            <name>org.zkoss.theme.preferred</name>
            <value>___THEME_NAME___</value>
        </library-property> 
     ```


  - Use cookie to switch theme, add a cookie
    ```
    zktheme=___THEME_NAME___
    ```
It does not require a server restart, but user has to refresh the browser.

Please refer to [ZK Developer's Reference/Theming and Styling/Switching Themes](https://www.zkoss.org/wiki/ZK_Developer%27s_Reference/Theming_and_Styling/Switching_Themes).

# Use cases
## Change primary color
`src/main/resources/web/zul/less/_zkvariables.less` > `@colorPrimary`

## Change base font
`src/main/resources/web/zul/less/_zkvariables.less` > `@baseFontSize`, `@baseTitleFontFamily`, `@baseContentFontFamily`

## Change margin and padding
Different components have different margin and padding, search "margin" and "padding" among all `.less` files.


# Customize Previous Themes

## breeze
check out the branch `breeze` of this repository

## atlantic 
visit https://github.com/zkoss/atlantic and follow the readme.

## silvertail, sapphire
visit https://github.com/zkoss/zkthemes and follow the readme.
